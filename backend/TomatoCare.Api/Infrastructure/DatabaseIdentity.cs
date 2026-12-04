using System.Data.Common;
using Microsoft.EntityFrameworkCore.Diagnostics;

namespace TomatoCare.Api.Infrastructure;

public sealed class DatabaseIdentity(IHttpContextAccessor context) : DbConnectionInterceptor
{
    private DbCommand IdentityCommand(DbConnection connection)
    {
        var user = context.HttpContext?.User;
        var subject = user?.Identity?.IsAuthenticated == true ? user.UserId().ToString() : "";
        var command = connection.CreateCommand();
        command.CommandText = "select set_config('tomatocare.subject', @subject, false)";
        var parameter = command.CreateParameter();
        parameter.ParameterName = "subject";
        parameter.Value = subject;
        command.Parameters.Add(parameter);
        return command;
    }

    public override void ConnectionOpened(DbConnection connection, ConnectionEndEventData eventData)
    {
        using var command = IdentityCommand(connection);
        command.ExecuteNonQuery();
    }

    public override async Task ConnectionOpenedAsync(DbConnection connection, ConnectionEndEventData eventData,
        CancellationToken cancellationToken = default)
    {
        await using var command = IdentityCommand(connection);
        await command.ExecuteNonQueryAsync(cancellationToken);
    }
}
