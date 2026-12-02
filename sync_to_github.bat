@echo off
chcp 65001 >nul
set "SRC=D:\Game"
set "DST=C:\Users\SkKni\Documents\GitHub\knight-elite"
set "GIT=C:\Users\SkKni\AppData\Local\GitHubDesktop\app-3.7.1\resources\app\git\cmd\git.exe"

if not exist "%DST%" (
  echo CHYBA: Cilova slozka "%DST%" neexistuje!
  pause
  exit /b 1
)

echo [1/3] Synchronizuji "%SRC%" -> "%DST%" ...
robocopy "%SRC%" "%DST%" /MIR /XD ".git" ".github" "Ikonky" "Skilltree" /XF "sync_to_github.bat" "game.js" "_preview.html" "README.md" ".gitignore" /R:1 /W:1 /NFL /NDL /NJH /NJS
if errorlevel 8 (
  echo.
  echo CHYBA pri synchronizaci ^(robocopy errorlevel %errorlevel%^)!
  pause
  exit /b %errorlevel%
)

if exist "%DST%\game.js" del /f /q "%DST%\game.js"
if exist "%DST%\_preview.html" del /f /q "%DST%\_preview.html"

if not exist "%GIT%" (
  echo.
  echo Git CLI nebyl nalezen v GitHub Desktop.
  echo Otevri GitHub Desktop -> Commit to main -> Push origin!
  pause
  exit /b 0
)

echo [2/3] Pripravuji commit v "%DST%" ...
"%GIT%" -C "%DST%" add -A
"%GIT%" -C "%DST%" diff --cached --quiet
if %errorlevel%==0 (
  echo Zadne nove zmeny ke commitu.
) else (
  "%GIT%" -C "%DST%" commit -m "Backup & update Knight's Path (%DATE% %TIME:~0,5%)"
  if errorlevel 1 (
    echo CHYBA pri commitu! Zkontroluj GitHub Desktop.
    pause
    exit /b 1
  )
)

echo [3/3] Odesilam na GitHub (git push)...
set "GIT_TERMINAL_PROMPT=0"
set "GCM_INTERACTIVE=never"
"%GIT%" -C "%DST%" push origin main
if errorlevel 1 (
  echo.
  echo POZOR: Automaticky push selhal ^(mozna nejsi prihlaseny v Git nebo jsi offline^).
  echo Zmeny jsou ale bezpecne commitnute lokalne - otevri GitHub Desktop a klikni Push origin!
  pause
  exit /b 1
)

echo.
echo ========================================================
echo HOTOVO! Projekt i artwork jsou bezpecne ulozene na GitHubu.
echo ========================================================
pause
