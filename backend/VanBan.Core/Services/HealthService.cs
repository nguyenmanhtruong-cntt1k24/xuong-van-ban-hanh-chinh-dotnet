namespace VanBan.Services;
public sealed class HealthService(IDatabaseReadiness readiness) : IHealthService
{
    public bool IsReady() => readiness.IsReady();
}
