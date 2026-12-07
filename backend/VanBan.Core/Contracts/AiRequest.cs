namespace VanBan.Contracts;
public sealed record AiRequest(string Provider, string Key = "", string Model = "", string Prompt = "", string Mode = "generate");
