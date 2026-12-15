@echo off
title Tests - Calculadora de Cubicacion
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 goto sin_node
node --test
pause
exit /b 0

:sin_node
echo [FALTA] Node.js no esta instalado.
echo Descargalo de https://nodejs.org/ (version LTS) y vuelve a intentar.
echo Los tests igual se ejecutan solos en GitHub cada vez que subes cambios.
pause
exit /b 1
