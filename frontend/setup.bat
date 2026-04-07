@echo off
echo ========================================
echo Circular Intelligence Platform Setup
echo ========================================
echo.

:: Create directory structure
echo Creating directory structure...
mkdir src\app\dashboard 2>nul
mkdir src\app\analysis 2>nul
mkdir src\app\routes 2>nul
mkdir src\components\ui 2>nul
mkdir src\components\providers 2>nul
mkdir src\components\dashboard 2>nul
mkdir src\lib 2>nul
mkdir public 2>nul

echo Moving files to correct locations...

:: Move app files
move /Y "src-app-globals.css" "src\app\globals.css" 2>nul
move /Y "src-app-layout.tsx" "src\app\layout.tsx" 2>nul
move /Y "src-app-page.tsx" "src\app\page.tsx" 2>nul
move /Y "src-app-dashboard-page.tsx" "src\app\dashboard\page.tsx" 2>nul
move /Y "src-app-analysis-page.tsx" "src\app\analysis\page.tsx" 2>nul
move /Y "src-app-routes-page.tsx" "src\app\routes\page.tsx" 2>nul

:: Move component files
move /Y "src-components-ui-button.tsx" "src\components\ui\button.tsx" 2>nul
move /Y "src-components-ui-card.tsx" "src\components\ui\card.tsx" 2>nul
move /Y "src-components-ui-badge.tsx" "src\components\ui\badge.tsx" 2>nul
move /Y "src-components-ui-progress.tsx" "src\components\ui\progress.tsx" 2>nul
move /Y "src-components-ui-select.tsx" "src\components\ui\select.tsx" 2>nul
move /Y "src-components-ui-theme-toggle.tsx" "src\components\ui\theme-toggle.tsx" 2>nul
move /Y "src-components-providers-theme-provider.tsx" "src\components\providers\theme-provider.tsx" 2>nul

:: Move lib files
move /Y "src-lib-utils.ts" "src\lib\utils.ts" 2>nul

echo Files organized!
echo.
echo Installing dependencies...
call npm install

echo.
echo ========================================
echo Setup complete!
echo.
echo To start the development server:
echo   npm run dev
echo.
echo Then open http://localhost:3000
echo ========================================
