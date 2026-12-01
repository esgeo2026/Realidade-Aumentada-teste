@echo off
rem Abre a linha do tempo no navegador deste computador. Precisa do Node instalado e de internet.
rem Para parar, feche a janela preta.
cd /d "%~dp0"
where node >nul 2>nul || (echo Nao encontrei o Node neste computador. & pause & exit /b 1)
start "" "http://localhost:8130/"
node ferramentas/servidor-local.js . 8130
pause
