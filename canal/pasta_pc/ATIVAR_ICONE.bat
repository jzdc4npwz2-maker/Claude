@echo off
rem Liga o icone do Andre nesta pasta (so mexe nesta pasta).
cd /d "%~dp0"
attrib +h +s desktop.ini
attrib +h icone_andre.ico
attrib +r "%cd%"
ie4uinit.exe -show 2>nul
echo Pronto! Se o icone nao mudar na hora, aperte F5 na pasta de cima.
pause
