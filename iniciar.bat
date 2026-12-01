@echo off
setlocal EnableExtensions
chcp 65001 >nul
cd /d "%~dp0"
title Varal
set "PYTHONIOENCODING=utf-8"

rem ---- Acha o Python (py launcher ou python no PATH) ----
set "PY="
where py >nul 2>&1 && py -3 --version >nul 2>&1 && set "PY=py -3"
if not defined PY (
  where python >nul 2>&1 && python --version >nul 2>&1 && set "PY=python"
)
if not defined PY (
  echo.
  echo  [ERRO] Python nao encontrado.
  echo  Instale o Python 3 em https://www.python.org/downloads/
  echo  e marque a opcao "Add python.exe to PATH" na instalacao.
  echo.
  pause
  exit /b 1
)

rem ---- Cria o ambiente virtual na primeira vez ----
if not exist ".venv\Scripts\python.exe" (
  echo  Criando ambiente virtual .venv ^(so na primeira vez^)...
  %PY% -m venv .venv
  if errorlevel 1 (
    echo  [ERRO] Nao consegui criar o .venv
    pause
    exit /b 1
  )
  ".venv\Scripts\python.exe" -m pip install --disable-pip-version-check -q -r requirements.txt
)

rem ---- Sobe o servidor (repasse argumentos, ex: iniciar.bat --rede) ----
".venv\Scripts\python.exe" server.py %*
if errorlevel 1 pause
endlocal
