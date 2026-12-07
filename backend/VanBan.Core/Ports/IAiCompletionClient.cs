namespace VanBan.Ports;
public interface IAiCompletionClient
{
    Task<string> Complete(string endpoint, string key, string model, string task, string prompt, CancellationToken cancellationToken);
}
