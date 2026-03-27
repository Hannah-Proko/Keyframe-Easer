@echo off
echo ============================================
echo   Keyframe Easer - Installer
echo ============================================
echo.

:: 1. Enable unsigned extensions (registry)
echo [1/2] Enabling unsigned extensions...
reg add "HKCU\Software\Adobe\CSXS.9" /v PlayerDebugMode /t REG_SZ /d 1 /f >nul 2>&1
reg add "HKCU\Software\Adobe\CSXS.10" /v PlayerDebugMode /t REG_SZ /d 1 /f >nul 2>&1
reg add "HKCU\Software\Adobe\CSXS.11" /v PlayerDebugMode /t REG_SZ /d 1 /f >nul 2>&1
reg add "HKCU\Software\Adobe\CSXS.12" /v PlayerDebugMode /t REG_SZ /d 1 /f >nul 2>&1
echo    Done.

:: 2. Copy extension to CEP folder
echo [2/2] Installing extension...
set "TARGET=%APPDATA%\Adobe\CEP\extensions\com.hannah.keyframe-easer"
if exist "%TARGET%" rmdir /s /q "%TARGET%"
mkdir "%TARGET%" >nul 2>&1
xcopy /s /e /q /y "%~dp0CSXS" "%TARGET%\CSXS\" >nul
xcopy /s /e /q /y "%~dp0client" "%TARGET%\client\" >nul
xcopy /s /e /q /y "%~dp0host" "%TARGET%\host\" >nul
copy /y "%~dp0.debug" "%TARGET%\.debug" >nul
echo    Done.

echo.
echo ============================================
echo   Installation complete!
echo   Restart Premiere Pro, then go to:
echo   Window ^> Extensions ^> Keyframe Easer
echo ============================================
echo.
pause
