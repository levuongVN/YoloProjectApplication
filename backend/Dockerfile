# syntax=docker/dockerfile:1
FROM mcr.microsoft.com/dotnet/sdk:10.0-noble AS build
WORKDIR /src
COPY backend/TomatoCare.Api/TomatoCare.Api.csproj backend/TomatoCare.Api/packages.lock.json ./TomatoCare.Api/
RUN dotnet restore TomatoCare.Api/TomatoCare.Api.csproj --locked-mode
COPY backend/TomatoCare.Api/ ./TomatoCare.Api/
RUN dotnet publish TomatoCare.Api/TomatoCare.Api.csproj -c Release --no-restore -o /publish /p:UseAppHost=false

# This target runs fixture-based Linux verification without adding the SDK to production.
FROM build AS verification
COPY backend/TomatoCare.Tests/TomatoCare.Tests.csproj backend/TomatoCare.Tests/packages.lock.json ./TomatoCare.Tests/
RUN dotnet restore TomatoCare.Tests/TomatoCare.Tests.csproj --locked-mode
COPY backend/TomatoCare.Tests/ ./TomatoCare.Tests/
RUN dotnet build TomatoCare.Tests/TomatoCare.Tests.csproj -c Release --no-restore
ENTRYPOINT ["dotnet", "test", "TomatoCare.Tests/TomatoCare.Tests.csproj", "-c", "Release", "--no-build"]

FROM mcr.microsoft.com/dotnet/aspnet:10.0-noble AS runtime
RUN apt-get update && apt-get install -y --no-install-recommends curl \
    && rm -rf /var/lib/apt/lists/* \
    && install -d -m 0700 -o app -g app /var/lib/tomatocare/keys
WORKDIR /app
COPY --from=build /publish/ ./
ENV ASPNETCORE_HTTP_PORTS=8080
EXPOSE 8080
USER app
ENTRYPOINT ["dotnet", "TomatoCare.Api.dll"]
