@echo off
chcp 65001 >nul
title Instalador - Sorteio Omterra (Wheel)

echo ========================================================
echo   INSTALADOR AUTOMATICO - SORTEIO OMTERRA (WHEEL)
echo ========================================================
echo.
echo Este script vai:
echo  1. Verificar/instalar o XAMPP
echo  2. Copiar os arquivos do sorteio para C:\xampp\htdocs\wheel
echo  3. Ajustar permissoes da pasta data/
echo  4. Iniciar o Apache
echo  5. Abrir o navegador em http://localhost/wheel/
echo.
echo AVISO: Este script precisa de acesso de Administrador e internet.
echo.

powershell -NoProfile -ExecutionPolicy Bypass -Command "& '%~dp0INSTALAR.ps1'"

pause