; Roadforge 7.5.4 - NSIS installer
Unicode true
SetCompressor /SOLID lzma
!include "MUI2.nsh"
!include "LogicLib.nsh"
!include "FileFunc.nsh"

!define NAME "Roadforge"
!define OLDNAME "RoadCraft Suite Studio"
!define VER "7.5.4"
!define VERC "7.5.4"
!define EXE "RoadCraft Suite Studio.exe"
!define UKEY "Software\Microsoft\Windows\CurrentVersion\Uninstall\RoadCraft Suite Studio"

Name "${NAME} ${VERC}"
OutFile "Instalar_Roadforge_${VERC}.exe"
RequestExecutionLevel user
InstallDir "$LOCALAPPDATA\Programs\RoadCraft Suite Studio"
BrandingText "${NAME} ${VERC} - TCN Design Studio"
ShowInstDetails nevershow
ShowUninstDetails nevershow

VIProductVersion "7.5.4.0"
VIAddVersionKey /LANG=1033 "ProductName" "Roadforge"
VIAddVersionKey /LANG=1033 "FileDescription" "Roadforge installer 7.5.4"
VIAddVersionKey /LANG=1033 "CompanyName" "TCN Design Studio (personal use)"
VIAddVersionKey /LANG=1033 "ProductVersion" "7.5.4"
VIAddVersionKey /LANG=1033 "FileVersion" "7.5.4"
VIAddVersionKey /LANG=1033 "LegalCopyright" "Personal use - based on Auralis RoadCraft Studio (MIT)"

; ---- Estilo Forge ----
!define MUI_ICON "rf.ico"
!define MUI_UNICON "rf.ico"
!define MUI_BGCOLOR "111315"
!define MUI_TEXTCOLOR "F3F4F5"
!define MUI_WELCOMEFINISHPAGE_BITMAP "lateral.bmp"
!define MUI_UNWELCOMEFINISHPAGE_BITMAP "lateral.bmp"
!define MUI_HEADERIMAGE
!define MUI_HEADERIMAGE_RIGHT
!define MUI_HEADERIMAGE_BITMAP "cabecera.bmp"
!define MUI_HEADERIMAGE_UNBITMAP "cabecera.bmp"
!define MUI_HEADER_TRANSPARENT_TEXT
!define MUI_INSTFILESPAGE_COLORS "F3F4F5 17191B"
!define MUI_INSTFILESPAGE_PROGRESSBAR "smooth"
!define MUI_ABORTWARNING
!define MUI_ABORTWARNING_TEXT "Cancel Roadforge setup? Your data is unchanged."

!define MUI_WELCOMEPAGE_TITLE "Roadforge ${VERC}"
!define MUI_WELCOMEPAGE_TEXT "$(TXT_BIENVENIDA)"
!insertmacro MUI_PAGE_WELCOME
!define MUI_COMPONENTSPAGE_NODESC
!define MUI_PAGE_HEADER_TEXT "Shortcuts"
!define MUI_PAGE_HEADER_SUBTEXT "Choose where to create shortcuts."
!define MUI_COMPONENTSPAGE_TEXT_TOP "Select the shortcuts you want to create."
!insertmacro MUI_PAGE_COMPONENTS
!define MUI_PAGE_HEADER_TEXT "Installing Roadforge ${VERC}"
!define MUI_PAGE_HEADER_SUBTEXT "Copying program files. Your data is preserved."
!insertmacro MUI_PAGE_INSTFILES
!define MUI_FINISHPAGE_TITLE "Roadforge ${VERC} installed"
!define MUI_FINISHPAGE_TEXT "$(TXT_FINAL)"
!define MUI_FINISHPAGE_RUN "$INSTDIR\${EXE}"
!define MUI_FINISHPAGE_RUN_TEXT "Launch Roadforge now"
!define MUI_FINISHPAGE_RUN_NOTCHECKED
!define MUI_FINISHPAGE_NOREBOOTSUPPORT
!define MUI_PAGE_CUSTOMFUNCTION_SHOW ShowLaunchOption
!define MUI_PAGE_CUSTOMFUNCTION_DESTROYED DestroyLaunchOption
!insertmacro MUI_PAGE_FINISH

!define MUI_PAGE_HEADER_TEXT "Uninstall Roadforge"
!define MUI_PAGE_HEADER_SUBTEXT "Choose whether to keep your user data after uninstalling."
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES

!insertmacro MUI_LANGUAGE "English"

Var LaunchOptionFont

Function ShowLaunchOption
  ; The themed checkbox does not honor SetCtlColors on a dark page.
  System::Call 'UXTHEME::SetWindowTheme(p$mui.FinishPage.Run,w" ",w" ")'
  SetCtlColors $mui.FinishPage.Run "FFD478" "111315"
  CreateFont $LaunchOptionFont "$(^Font)" "9" "700"
  SendMessage $mui.FinishPage.Run ${WM_SETFONT} $LaunchOptionFont 1
FunctionEnd

Function DestroyLaunchOption
  System::Call 'GDI32::DeleteObject(p $LaunchOptionFont)'
FunctionEnd

Var Actualiza
Var DatosAntes
Var DatosDespues
LangString TXT_BIENVENIDA 1033 "$\r$\nPersonal vehicle editor for ROADCRAFT.$\r$\n$\r$\nSetup updates Roadforge in its existing folder.$\r$\n$\r$\nYour settings, drafts, recipes, infinite sand and speedometer settings and backups are kept in a separate folder.$\r$\n$\r$\nClose Roadforge before continuing."
LangString TXT_FINAL 1033 "$\r$\nSetup is complete.$\r$\n$\r$\n$DatosDespues$\r$\n$\r$\nWindows may refresh the desktop icon after a restart."

Function CerrarEditor
  retry:
  ClearErrors
  IfFileExists "$INSTDIR\${EXE}" 0 helper
  FileOpen $0 "$INSTDIR\${EXE}" a
  ${If} ${Errors}
    MessageBox MB_RETRYCANCEL|MB_ICONEXCLAMATION "Close Roadforge and click Retry." IDRETRY retry
    Abort
  ${EndIf}
  FileClose $0
  helper:
  ClearErrors
  IfFileExists "$INSTDIR\resources\arena\sand-helper.exe" 0 gauges
  FileOpen $0 "$INSTDIR\resources\arena\sand-helper.exe" a
  ${If} ${Errors}
    MessageBox MB_RETRYCANCEL|MB_ICONEXCLAMATION "Close Roadforge and its infinite sand helper, then click Retry." IDRETRY retry
    Abort
  ${EndIf}
  FileClose $0
  gauges:
  ClearErrors
  IfFileExists "$INSTDIR\resources\velocimetro\rf-gauges.exe" 0 fin
  FileOpen $0 "$INSTDIR\resources\velocimetro\rf-gauges.exe" a
  ${If} ${Errors}
    MessageBox MB_RETRYCANCEL|MB_ICONEXCLAMATION "Close Roadforge and its speedometer helper (rf-gauges.exe), then click Retry." IDRETRY retry
    Abort
  ${EndIf}
  FileClose $0
  fin:
FunctionEnd

; Cuenta y mide los archivos importantes de los datos del usuario (para comprobar que no se pierde nada)
Function Foto
  ; devuelve en $R9 "n|bytes" de settings.json, receta.json, arena_infinita.json y la carpeta backups
  Push $R0
  Push $R1
  StrCpy $R9 0
  StrCpy $R8 0
  StrCpy $R0 "$APPDATA\RoadCraft Studio"
  ${If} ${FileExists} "$R0\settings.json"
    ${GetSize} "$R0" "/M=settings.json /S=0B /G=0" $R1 $2 $3
    IntOp $R9 $R9 + 1
    IntOp $R8 $R8 + $R1
  ${EndIf}
  ${If} ${FileExists} "$R0\receta.json"
    ${GetSize} "$R0" "/M=receta.json /S=0B /G=0" $R1 $2 $3
    IntOp $R9 $R9 + 1
    IntOp $R8 $R8 + $R1
  ${EndIf}
  ${If} ${FileExists} "$R0\arena_infinita.json"
    IntOp $R9 $R9 + 1
  ${EndIf}
  ${If} ${FileExists} "$R0\backups\*.*"
    ${GetSize} "$R0\backups" "/S=0K" $R1 $2 $3
    IntOp $R9 $R9 + $2
    IntOp $R8 $R8 + $R1
  ${EndIf}
  ${If} ${FileExists} "$R0\Local Storage\*.*"
    ${GetSize} "$R0\Local Storage" "/S=0B" $R1 $2 $3
    IntOp $R9 $R9 + $2
  ${EndIf}
  StrCpy $R9 "$R9|$R8"
  Pop $R1
  Pop $R0
FunctionEnd

Function .onInit
  StrCpy $Actualiza "0"
  IfFileExists "$INSTDIR\${EXE}" 0 +2
    StrCpy $Actualiza "1"
FunctionEnd

Section "-Programa" SecProg
  SectionIn RO
  Call CerrarEditor
  Call Foto
  StrCpy $DatosAntes $R9
  ; copia del programa anterior por si hubiera que volver atrás
  ${If} ${FileExists} "$INSTDIR\resources\app.asar"
    ReadRegStr $0 HKCU "${UKEY}" "DisplayVersion"
    ${If} $0 == ""
      StrCpy $0 "anterior"
    ${EndIf}
    ${IfNot} ${FileExists} "$INSTDIR\resources\app.asar.v$0.bak"
      CopyFiles /SILENT "$INSTDIR\resources\app.asar" "$INSTDIR\resources\app.asar.v$0.bak"
    ${EndIf}
  ${EndIf}
  SetOutPath "$INSTDIR"
  SetOverwrite on
  File /r /x "$$PLUGINSDIR" /x "Desinstalar.exe" "app\*.*"
  WriteUninstaller "$INSTDIR\Desinstalar.exe"
  Delete "$DESKTOP\${OLDNAME}.lnk"
  RMDir /r "$SMPROGRAMS\${OLDNAME}"
  WriteRegStr HKCU "${UKEY}" "DisplayName" "${NAME}"
  WriteRegStr HKCU "${UKEY}" "DisplayVersion" "${VER}"
  WriteRegStr HKCU "${UKEY}" "Publisher" "TCN Design Studio (personal use)"
  WriteRegStr HKCU "${UKEY}" "DisplayIcon" "$INSTDIR\resources\roadforge.ico"
  WriteRegStr HKCU "${UKEY}" "UninstallString" '"$INSTDIR\Desinstalar.exe"'
  WriteRegStr HKCU "${UKEY}" "InstallLocation" "$INSTDIR"
  WriteRegDWORD HKCU "${UKEY}" "NoModify" 1
  WriteRegDWORD HKCU "${UKEY}" "NoRepair" 1
  ${GetSize} "$INSTDIR" "/S=0K" $0 $1 $2
  WriteRegDWORD HKCU "${UKEY}" "EstimatedSize" $0
  ; comprobación de datos
  Call Foto
  ${If} $R9 == $DatosAntes
    StrCpy $DatosDespues "Your user data was preserved."
  ${Else}
    StrCpy $DatosDespues "User data changed during setup. Check %APPDATA%\RoadCraft Studio."
  ${EndIf}
  FileOpen $0 "$INSTDIR\instalacion-${VER}.log" w
  FileWrite $0 "Roadforge ${VER}$\r$\nData before: $DatosAntes$\r$\nData after: $R9$\r$\n"
  FileClose $0
SectionEnd

Section "Desktop shortcut" SecEsc
  CreateShortCut "$DESKTOP\${NAME}.lnk" "$INSTDIR\${EXE}" "" "$INSTDIR\resources\roadforge.ico" 0
SectionEnd

Section "Start menu shortcut" SecMenu
  CreateDirectory "$SMPROGRAMS\${NAME}"
  CreateShortCut "$SMPROGRAMS\${NAME}\${NAME}.lnk" "$INSTDIR\${EXE}" "" "$INSTDIR\resources\roadforge.ico" 0
  CreateShortCut "$SMPROGRAMS\${NAME}\Uninstall ${NAME}.lnk" "$INSTDIR\Desinstalar.exe" "" "$INSTDIR\resources\roadforge.ico" 0
SectionEnd

Section "Uninstall"
  ; Se quita solo el programa; los datos de %APPDATA%\RoadCraft Studio se conservan salvo que el usuario diga que sí.
  Delete "$DESKTOP\${NAME}.lnk"
  RMDir /r "$SMPROGRAMS\${NAME}"
  IfFileExists "$INSTDIR\${EXE}" 0 +2
    RMDir /r "$INSTDIR"
  DeleteRegKey HKCU "${UKEY}"
  MessageBox MB_YESNO|MB_ICONQUESTION|MB_DEFBUTTON2 "Also delete your Roadforge settings, drafts, recipes and backups?$\r$\n$\r$\nChoose No to keep your data for a future installation." IDNO fin
    RMDir /r "$APPDATA\RoadCraft Studio"
  fin:
SectionEnd
