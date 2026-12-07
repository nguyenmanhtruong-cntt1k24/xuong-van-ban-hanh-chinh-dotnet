using Microsoft.Extensions.Configuration;
namespace VanBan.Repositories;
public sealed class SqlUnitOfWorkFactory(IConfiguration configuration) : IUnitOfWorkFactory
{
    public IUnitOfWork Create() => new Db(configuration);
}
