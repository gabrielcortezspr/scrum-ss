@echo off
rem Igual ao iniciar.bat, mas libera o acesso pra outras pessoas da rede (pelo IP desta maquina).
call "%~dp0iniciar.bat" --rede %*
