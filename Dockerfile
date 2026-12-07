# syntax=docker/dockerfile:1
# Obraz aplikacji: frontend (Vite) budowany do wwwroot backendu, całość serwowana przez ASP.NET Core.

# ---------- 1. Frontend ----------
FROM node:22-alpine AS frontend
WORKDIR /src/frontend
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci
COPY frontend/ ./
# vite.config.ts zapisuje wynik do ../backend/src/Onboarding.Api/wwwroot
RUN npm run build

# ---------- 2. Backend ----------
FROM mcr.microsoft.com/dotnet/sdk:10.0 AS backend
WORKDIR /src
COPY backend/src/Onboarding.Api/Onboarding.Api.csproj backend/src/Onboarding.Api/
RUN dotnet restore backend/src/Onboarding.Api/Onboarding.Api.csproj -r linux-x64
COPY backend/src/ backend/src/
# seed.sql jest osadzany w aplikacji jako zasób
COPY db/seed.sql db/seed.sql
COPY --from=frontend /src/backend/src/Onboarding.Api/wwwroot backend/src/Onboarding.Api/wwwroot
# Publikacja dla linux-x64 (zależna od środowiska uruchomieniowego obrazu aspnet)
RUN dotnet publish backend/src/Onboarding.Api/Onboarding.Api.csproj -c Release -r linux-x64 --self-contained false -o /app --no-restore

# ---------- 3. Runtime ----------
FROM mcr.microsoft.com/dotnet/aspnet:10.0 AS runtime
WORKDIR /app
# libgssapi-krb5-2: opcjonalna zależność Npgsql (bez niej w logu pojawia się ostrzeżenie przy łączeniu z bazą)
RUN apt-get update \
    && apt-get install -y --no-install-recommends libgssapi-krb5-2 \
    && rm -rf /var/lib/apt/lists/*
# Klucze ciasteczek sesji na wolumenie (należącym do użytkownika aplikacji, nie roota)
RUN mkdir -p /data/keys && chown $APP_UID /data/keys
COPY --from=backend /app ./
# Obraz aspnet nasłuchuje domyślnie na porcie 8080 (ASPNETCORE_HTTP_PORTS)
ENV DataProtection__KeysPath=/data/keys
VOLUME /data/keys
EXPOSE 8080
USER $APP_UID
ENTRYPOINT ["dotnet", "Onboarding.Api.dll"]
