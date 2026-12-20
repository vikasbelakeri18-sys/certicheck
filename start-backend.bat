@echo off
cd /d "%~dp0backend"
if not exist .env (echo Copy .env.example to .env and configure MySQL, Firebase and Gemini first. & pause & exit /b 1)
for /f "usebackq eol=# tokens=1,* delims==" %%A in (".env") do set "%%A=%%B"
call mvnw.cmd spring-boot:run
