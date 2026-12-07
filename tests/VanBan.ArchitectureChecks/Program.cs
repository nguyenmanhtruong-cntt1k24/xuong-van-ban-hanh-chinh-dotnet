// Công dụng: bảo vệ ranh giới Core và hồi quy auth/AI/Word/migration sau khi tách project.
using System.IO.Compression;
using System.Text;
using System.Reflection;
using System.Text.Json.Nodes;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using VanBan;
using VanBan.Controllers;
using VanBan.Data;
using VanBan.Entities;
using VanBan.Repositories;
using VanBan.Services;

var checks = 0;
void Check(bool condition, string name)
{
    if (!condition) throw new Exception("FAIL: " + name);
    checks++;
    Console.WriteLine("PASS: " + name);
}
void Reject(Action action, BusinessError code, string name)
{
    try { action(); }
    catch (BusinessException error) { Check(error.Code == code, name); return; }
    throw new Exception("Expected rejection: " + name);
}

var core = typeof(Auth).Assembly;
Check(!core.GetReferencedAssemblies().Any(a => a.Name is { } name &&
    (name.StartsWith("Microsoft.AspNetCore") || name.StartsWith("Microsoft.EntityFrameworkCore") ||
     name.StartsWith("Microsoft.Data.SqlClient") || name.StartsWith("DocumentFormat.OpenXml") ||
     name == "VanBan.Infrastructure" || name == "VanBan.Api")), "Core assembly has no transport/storage dependencies");
Check(new[] { typeof(AuthenticationService), typeof(WorkspaceService), typeof(AdministrationService), typeof(AiService), typeof(DocumentExportService), typeof(Management), typeof(Storage) }
    .All(t => t.Assembly == core), "Business use cases live in Core");

var token = new string('a', 64);
var request = new RequestContext(token, "42", "127.0.0.1");
Check(Auth.Token(request) == Auth.Hash(token), "Session token hashes identically");
foreach (var invalid in new string?[] { null, "", new string('a', 63), new string('a', 65), new string('A', 64), new string('z', 64) })
    Check(Auth.Token(request with { SessionToken = invalid }) is null, "Malformed token rejected");

var sessionLookup = 0;
var revoked = new List<string>();
var accounts = Stub<IAccountsRepository>.Make((method, args) => method.Name switch
{
    "FindSessionAccount" => FindAccount(),
    "RevokeSession" => Revoke((string)args[0]!),
    "LockRole" => new UserAccount { Id = 42, IsActive = true, Role = "nguoidung" },
    _ => throw new Exception("Unexpected accounts call: " + method.Name)
});
UserAccount FindAccount() { sessionLookup++; return new UserAccount { Id = 42, IsActive = true, Role = "nguoidung", ProfileHash = "profile", Username = "sample" }; }
int Revoke(string hash) { revoked.Add(hash); return 1; }
var unit = Stub<IUnitOfWork>.Make((method, _) => method.Name switch
{
    "get_Accounts" => accounts,
    "Commit" or "Dispose" => null,
    _ => throw new Exception("Unexpected unit call: " + method.Name)
});
Check(Auth.Current(unit, request).Id == 42, "Matching account header accepted");
Reject(() => Auth.Current(unit, request with { AccountId = "43" }), BusinessError.Unauthenticated, "Mismatched account header rejected");
Reject(() => Auth.Current(unit, request with { AccountId = "" }), BusinessError.Unauthenticated, "Missing account header rejected");
Check(Auth.Current(unit, request with { AccountId = "" }, accountHeader: false).Id == 42, "Read current session does not require account header");
var beforeLookup = sessionLookup;
Reject(() => Auth.Current(unit, request with { SessionToken = null }), BusinessError.Unauthenticated, "Missing session rejected");
Check(sessionLookup == beforeLookup, "Invalid session stops before repository query");
Reject(() => Auth.Current(unit, request, editor: true), BusinessError.Forbidden, "Ordinary account cannot use editor operations");
Auth.Logout(unit, request);
Check(revoked.SequenceEqual(new[] { Auth.Hash(token) }), "Logout revokes only hashed incoming session");
Auth.Logout(unit, request with { SessionToken = "invalid" });
Check(revoked.Count == 1, "Malformed logout token never reaches repository");

var factory = Stub<IUnitOfWorkFactory>.Make((_, _) => unit);
string? charged = null;
var throttle = Stub<ILoginThrottleRepository>.Make((_, args) => { charged = (string)args[0]!; return false; });
var authentication = new AuthenticationService(factory, throttle);
Reject(() => authentication.Execute(request with { ClientAddress = "203.0.113.20" }, new AuthenticationRequest("register")), BusinessError.RateLimited, "Registration throttle rejects before writes");
Check(charged == Auth.Hash("register:203.0.113.20"), "Throttle uses client address from request adapter");

var authCalls = 0;
var authorize = Stub<IAuthenticationService>.Make((_, _) => { authCalls++; return null; });
var providerCalls = 0;
var provider = Stub<IAiCompletionClient>.Make((_, args) =>
{
    providerCalls++;
    Check((string)args[0]! == "https://api.openai.com/v1/chat/completions", "AI endpoint remains controlled by provider choice");
    return Task.FromResult("generated");
});
var ai = new AiService(authorize, provider);
var input = new AiRequest("openai", "test-key", "test-model", "draft");
Check(await ai.Generate(request, input, default) == "generated", "AI delegates I/O through port");
try { await ai.Generate(request, new AiRequest("unknown"), default); throw new Exception("Expected invalid provider rejection"); }
catch (BusinessException error) { Check(error.Code == BusinessError.Validation && providerCalls == 1 && authCalls == 2, "Invalid AI request authorized then rejected before provider call"); }

var bytes = new DocumentExportService(authorize, new WordDocumentWriter()).Export(request, new DocumentExportRequest("Document regression sample", null));
using (var zip = new ZipArchive(new MemoryStream(bytes)))
{
    var document = zip.GetEntry("word/document.xml");
    Check(document is not null, "Word adapter creates a DOCX package");
    using var reader = new StreamReader(document!.Open());
    Check(reader.ReadToEnd().Contains("Document regression sample"), "Export preserves document content");
}

using (var db = new ApplicationDbContext(new DbContextOptionsBuilder<ApplicationDbContext>()
    .UseSqlServer("Server=unused;Database=unused;Integrated Security=true").Options))
{
    Check(db.Database.GetMigrations().SequenceEqual(new[] { "20261130024621_InitialSchema" }), "Migration identity discovered in Infrastructure without database connection");
    Check(db.Model.GetEntityTypes().Count() == 12, "EF mapping still has twelve business tables");
}
// Serialization is part of the existing FE contract: camelCase and omitted optional fields.
var jsonOptions = new System.Text.Json.JsonSerializerOptions(System.Text.Json.JsonSerializerDefaults.Web);
JsonNode Json<T>(T value) => System.Text.Json.JsonSerializer.SerializeToNode(value, jsonOptions)!;
void SameJson<T>(T value, string expected, string name) => Check(JsonNode.DeepEquals(Json(value), JsonNode.Parse(expected)), name);
SameJson(new AuthenticationResponse { Ok = true }, "{\"ok\":true}", "Auth success omits user/message");
SameJson(new AuthenticationResponse { Message = "registered" }, "{\"message\":\"registered\"}", "Registration omits user/ok");
SameJson(new CurrentAccountResponse(new PublicAccount(42, "sample", "Sample", "nguoidung", true)),
    "{\"user\":{\"id\":42,\"username\":\"sample\",\"name\":\"Sample\",\"role\":\"nguoidung\",\"active\":true}}", "Account shape and casing unchanged");
SameJson(new SavedResponse(), "{\"saved\":true}", "Workspace save envelope unchanged");
SameJson(new AdministrationResult(), "{\"saved\":true}", "Admin empty mutation result has only saved");
SameJson(new AdministrationResult { Id = JsonValue.Create("TPL") }, "{\"id\":\"TPL\",\"saved\":true}", "Template ID remains string");
SameJson(new AdministrationResult { Id = JsonValue.Create(7) }, "{\"id\":7,\"saved\":true}", "Admin record ID remains number");
SameJson(new AdministrationResult { Inserted = 0, Skipped = 3 }, "{\"inserted\":0,\"skipped\":3,\"saved\":true}", "Import zero count remains present");
SameJson(new AdministrationResult { Versions = [] }, "{\"versions\":[],\"saved\":true}", "History preserves saved and empty versions");
SameJson(new AdministrationResult { Bundle = new ContentBundle(1, [], [], []) }, "{\"bundle\":{\"format\":1,\"templates\":[],\"tags\":[],\"units\":[]},\"saved\":true}", "Content export preserves saved and bundle");
Check(typeof(BusinessException).GetProperty("Status") is null && typeof(AuthenticationResult).GetProperty("StatusCode") is null,
    "Core failures and auth outcome expose no HTTP status");
foreach (var pair in new[] { (BusinessError.Validation, 400), (BusinessError.Unauthenticated, 401), (BusinessError.Forbidden, 403), (BusinessError.RateLimited, 429), (BusinessError.Unavailable, 503) })
    Check(BusinessErrorHttp.Status(pair.Item1) == pair.Item2, "HTTP adapter maps " + pair.Item1);
Check(BusinessErrorHttp.Status((BusinessError)999) == 500, "Unknown application failure maps to server error");

foreach (var (action, code, status) in new[]
{
    ("login", BusinessError.Unauthenticated, 401),
    ("register", BusinessError.Validation, 400),
    ("register", BusinessError.RateLimited, 429)
})
{
    var auth = Stub<IAuthenticationService>.Make((_, arguments) =>
    {
        Check(((AuthenticationRequest)arguments[1]!).Action == action, "Auth controller sends action to service");
        throw new BusinessException(code, "Rejected");
    });
    var context = new DefaultHttpContext();
    var payload = Encoding.UTF8.GetBytes(new JsonObject { ["action"] = action }.ToJsonString());
    context.Request.Body = new MemoryStream(payload);
    context.Request.ContentLength = payload.Length;
    context.Request.ContentType = "application/json";
    var controller = new AuthenticationController(auth) { ControllerContext = new ControllerContext { HttpContext = context } };
    var result = await controller.Execute();
    Check(result is IStatusCodeHttpResult response && response.StatusCode == status &&
        result is IValueHttpResult value && System.Text.Json.JsonSerializer.Serialize(value.Value) == "{\"error\":\"Rejected\"}",
        $"Auth controller returns {status} for {action} rejection");
}
var mapper = typeof(VanBan.Controllers.AuthenticationController).Assembly.GetType("VanBan.Controllers.ApiRequestBody")!;
T Map<T>(string name, JsonObject value) => (T)mapper.GetMethod(name)!.Invoke(null, [value])!;
var malformedAuth = Map<AuthenticationRequest>("Authentication", new JsonObject { ["action"] = "login", ["username"] = 123 });
Check(malformedAuth.Username == "", "Auth mapper preserves string-only fallback");
Check(Map<AiRequest>("Ai", new JsonObject()).Mode == "generate", "AI mapper preserves missing mode default");
var adminCommand = Map<AdministrationRequest>("Administration", new JsonObject
{
    ["kind"] = "template", ["id"] = "TPL", ["expectedVersion"] = "2", ["active"] = "true",
    ["body"] = "draft", ["fieldRules"] = new JsonArray(), ["unknown"] = "ignored"
});
var toData = typeof(AdministrationRequest).GetMethod("ToData", BindingFlags.Instance | BindingFlags.NonPublic)!;
var adminData = (JsonObject)toData.Invoke(adminCommand, [])!;
Check(adminCommand.HasExpectedVersion && adminCommand.ExpectedVersion is null && adminCommand.Active is null,
    "Admin mapper defers malformed scalar validation until service authorization");
Reject(() => adminData.Integer("expectedVersion"), BusinessError.Validation, "Admin numeric strings remain invalid");
Reject(() => adminData.Boolean("active"), BusinessError.Validation, "Admin boolean strings remain invalid");
Check(adminData.String("body") == "draft" && adminData["fieldRules"] is JsonArray && !adminData.ContainsKey("unknown"),
    "Template patch preserves open document fields and ignores unknown command metadata");
var draftDocument = new JsonObject { ["values"] = new JsonObject { ["custom"] = "value" }, ["blocks"] = new JsonArray() };
var workspaceRequest = Map<SaveWorkspaceRequest>("Workspace", new JsonObject { ["key"] = "workbench.draft.TPL", ["value"] = draftDocument });
Check(JsonNode.DeepEquals(workspaceRequest.Value, draftDocument), "Workspace mapper preserves extensible document values");
AdministrationRegression.Run(Check);
Console.WriteLine($"All {checks} checks passed. No database or external AI was used.");

public class Stub<T> : DispatchProxy where T : class
{
    public Func<MethodInfo, object?[], object?> Handler { get; set; } = null!;
    protected override object? Invoke(MethodInfo? targetMethod, object?[]? args) => Handler(targetMethod!, args ?? []);
    public static T Make(Func<MethodInfo, object?[], object?> handler)
    {
        var proxy = Create<T, Stub<T>>();
        ((Stub<T>)(object)proxy).Handler = handler;
        return proxy;
    }
}
