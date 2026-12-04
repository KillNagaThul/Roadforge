; Roadforge 7.0.7 · instalador NSIS con estilo Forge
Unicode true
SetCompressor /SOLID lzma
!include "MUI2.nsh"
!include "LogicLib.nsh"
!include "FileFunc.nsh"

!define NAME "Roadforge"
!define OLDNAME "RoadCraft Suite Studio"
!define VER "7.0.7"
!define VERC "7.0.7"
!define EXE "RoadCraft Suite Studio.exe"
!define UKEY "Software\Microsoft\Windows\CurrentVersion\Uninstall\RoadCraft Suite Studio"

Name "${NAME} ${VERC}"
OutFile "Instalar_Roadforge_${VERC}.exe"
RequestExecutionLevel user
InstallDir "$LOCALAPPDATA\Programs\RoadCraft Suite Studio"
BrandingText "${NAME} ${VERC} · TCN Design Studio"
ShowInstDetails nevershow
ShowUninstDetails nevershow

VIProductVersion "7.0.7.0"
VIAddVersionKey /LANG=1034 "ProductName" "Roadforge"
VIAddVersionKey /LANG=1034 "FileDescription" "Instalador de Roadforge 7.0.7"
VIAddVersionKey /LANG=1034 "CompanyName" "TCN Design Studio (uso personal)"
VIAddVersionKey /LANG=1034 "ProductVersion" "7.0.7"
VIAddVersionKey /LANG=1034 "FileVersion" "7.0.7"
VIAddVersionKey /LANG=1034 "LegalCopyright" "Uso personal · basado en Auralis RoadCraft Studio (MIT)"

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
!define MUI_ABORTWARNING_TEXT "¿Cancelar la instalación de Roadforge? Tus datos no se han tocado."

!define MUI_WELCOMEPAGE_TITLE "Roadforge ${VERC}"
!define MUI_WELCOMEPAGE_TEXT "$(TXT_BIENVENIDA)"
!insertmacro MUI_PAGE_WELCOME
!define MUI_COMPONENTSPAGE_NODESC
!define MUI_PAGE_HEADER_TEXT "Accesos directos"
!define MUI_PAGE_HEADER_SUBTEXT "Elige dónde quieres tener Roadforge."
!define MUI_COMPONENTSPAGE_TEXT_TOP "Marca los accesos que quieres crear. El programa se instala siempre."
!insertmacro MUI_PAGE_COMPONENTS
!define MUI_PAGE_HEADER_TEXT "Instalando Roadforge ${VERC}"
!define MUI_PAGE_HEADER_SUBTEXT "Copiando archivos del programa. Tus datos no se tocan."
!insertmacro MUI_PAGE_INSTFILES
!define MUI_FINISHPAGE_TITLE "Roadforge ${VERC} instalado"
!define MUI_FINISHPAGE_TEXT "$(TXT_FINAL)"
!define MUI_FINISHPAGE_RUN "$INSTDIR\${EXE}"
!define MUI_FINISHPAGE_RUN_TEXT "Abrir Roadforge ahora"
!define MUI_FINISHPAGE_NOREBOOTSUPPORT
!insertmacro MUI_PAGE_FINISH

!define MUI_PAGE_HEADER_TEXT "Desinstalar Roadforge"
!define MUI_PAGE_HEADER_SUBTEXT "Se quitará el programa. Tus datos se conservan."
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES

!insertmacro MUI_LANGUAGE "Spanish"

Var Actualiza
Var DatosAntes
Var DatosDespues
LangString TXT_BIENVENIDA 1034 "$\r$\nEditor personal de vehículos de ROADCRAFT.$\r$\n$\r$\nSi ya tienes Roadforge, esta versión se instala encima, en la misma carpeta.$\r$\n$\r$\nTus ajustes, borradores, recetas de «Mis modificaciones», arena infinita y copias de seguridad se conservan: están en otra carpeta y el instalador no la toca.$\r$\n$\r$\nCierra Roadforge antes de continuar."
LangString TXT_FINAL 1034 "$\r$\nTodo listo.$\r$\n$\r$\n$DatosDespues$\r$\n$\r$\nSi el icono antiguo sigue en el escritorio, Windows lo cambiará tras reiniciar."

Function CerrarEditor
  retry:
  ClearErrors
  IfFileExists "$INSTDIR\${EXE}" 0 helper
  FileOpen $0 "$INSTDIR\${EXE}" a
  ${If} ${Errors}
    MessageBox MB_RETRYCANCEL|MB_ICONEXCLAMATION "Roadforge está abierto. Ciérralo y pulsa Reintentar." IDRETRY retry
    Abort
  ${EndIf}
  FileClose $0
  helper:
  ClearErrors
  IfFileExists "$INSTDIR\resources\arena\sand-helper.exe" 0 fin
  FileOpen $0 "$INSTDIR\resources\arena\sand-helper.exe" a
  ${If} ${Errors}
    MessageBox MB_RETRYCANCEL|MB_ICONEXCLAMATION "El ayudante de arena infinita sigue abierto. Cierra el editor y pulsa Reintentar." IDRETRY retry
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
  File /r "app\*.*"
  WriteUninstaller "$INSTDIR\Desinstalar.exe"
  Delete "$DESKTOP\${OLDNAME}.lnk"
  RMDir /r "$SMPROGRAMS\${OLDNAME}"
  WriteRegStr HKCU "${UKEY}" "DisplayName" "${NAME}"
  WriteRegStr HKCU "${UKEY}" "DisplayVersion" "${VER}"
  WriteRegStr HKCU "${UKEY}" "Publisher" "TCN Design Studio (uso personal)"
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
    StrCpy $DatosDespues "✔ Tus datos están intactos (se han comprobado antes y después de instalar)."
  ${Else}
    StrCpy $DatosDespues "⚠ Tus datos han cambiado durante la instalación. Revisa %APPDATA%\RoadCraft Studio."
  ${EndIf}
  FileOpen $0 "$INSTDIR\instalacion-${VER}.log" w
  FileWrite $0 "Roadforge ${VER}$\r$\nDatos antes: $DatosAntes$\r$\nDatos despues: $R9$\r$\n"
  FileClose $0
SectionEnd

Section "Acceso directo en el escritorio" SecEsc
  CreateShortCut "$DESKTOP\${NAME}.lnk" "$INSTDIR\${EXE}" "" "$INSTDIR\resources\roadforge.ico" 0
SectionEnd

Section "Acceso en el menú Inicio" SecMenu
  CreateDirectory "$SMPROGRAMS\${NAME}"
  CreateShortCut "$SMPROGRAMS\${NAME}\${NAME}.lnk" "$INSTDIR\${EXE}" "" "$INSTDIR\resources\roadforge.ico" 0
  CreateShortCut "$SMPROGRAMS\${NAME}\Desinstalar ${NAME}.lnk" "$INSTDIR\Desinstalar.exe" "" "$INSTDIR\resources\roadforge.ico" 0
SectionEnd

Section "Uninstall"
  ; Se quita solo el programa; los datos de %APPDATA%\RoadCraft Studio se conservan salvo que el usuario diga que sí.
  Delete "$DESKTOP\${NAME}.lnk"
  RMDir /r "$SMPROGRAMS\${NAME}"
  IfFileExists "$INSTDIR\${EXE}" 0 +2
    RMDir /r "$INSTDIR"
  DeleteRegKey HKCU "${UKEY}"
  MessageBox MB_YESNO|MB_ICONQUESTION|MB_DEFBUTTON2 "¿Borrar también tus datos de Roadforge (ajustes, borradores, recetas y copias)?$\r$\n$\r$\nSi eliges No, se conservan por si vuelves a instalarlo." IDNO fin
    RMDir /r "$APPDATA\RoadCraft Studio"
  fin:
SectionEnd
