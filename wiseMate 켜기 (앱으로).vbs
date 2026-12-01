' wiseMate: starts the server with no visible window, then opens it as an app window.
'   - start-wisemate.bat runs hidden (it already exits early if the server is up)
'   - scripts\open-wisemate.bat waits for port 3000 and opens the app window
' To stop wiseMate, use "wiseMate 끄기.bat".

Option Explicit
Dim shell, fso, root
Set shell = CreateObject("WScript.Shell")
Set fso = CreateObject("Scripting.FileSystemObject")
root = fso.GetParentFolderName(WScript.ScriptFullName)

shell.CurrentDirectory = root
' 0 = hidden window, False = do not wait
shell.Run """" & fso.BuildPath(root, "start-wisemate.bat") & """ quiet", 0, False
shell.Run """" & fso.BuildPath(root, "scripts\open-wisemate.bat") & """", 0, False
