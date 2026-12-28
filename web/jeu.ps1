# Dit si un jeu est en plein écran au premier plan : une ligne « 1 nom » ou « 0 » à chaque changement. Rien n'est enregistré.
param([int]$parent)
Add-Type @'
using System; using System.Text; using System.Runtime.InteropServices;
public static class J {
  [StructLayout(LayoutKind.Sequential)] public struct R { public int L, T, Ri, B; }
  [StructLayout(LayoutKind.Sequential)] public struct M { public int s; public R m, w; public int f; }
  [DllImport("user32.dll")] static extern IntPtr GetForegroundWindow(); [DllImport("user32.dll")] static extern bool GetWindowRect(IntPtr h, out R r); [DllImport("user32.dll")] static extern int GetWindowLong(IntPtr h, int i);
  [DllImport("user32.dll")] static extern IntPtr MonitorFromWindow(IntPtr h, int f); [DllImport("user32.dll")] static extern bool GetMonitorInfo(IntPtr h, ref M m); [DllImport("user32.dll")] static extern int GetWindowThreadProcessId(IntPtr h, out int p); [DllImport("user32.dll")] static extern bool SetProcessDPIAware(); [DllImport("shell32.dll")] static extern int SHQueryUserNotificationState(out int s);
  public static void Init() { SetProcessDPIAware(); }
  public static int[] Etat() { var h = GetForegroundWindow(); int p = 0, s; if (h == IntPtr.Zero) return new[] { 0, 0, 0 }; GetWindowThreadProcessId(h, out p); SHQueryUserNotificationState(out s); R r; GetWindowRect(h, out r); var m = new M(); m.s = Marshal.SizeOf(m); GetMonitorInfo(MonitorFromWindow(h, 2), ref m);
    bool plein = r.L <= m.m.L && r.T <= m.m.T && r.Ri >= m.m.Ri && r.B >= m.m.B && (GetWindowLong(h, -16) & 0xC00000) != 0xC00000; return new[] { p, plein ? 1 : 0, s }; } }
'@
[J]::Init(); $dernier = ''; $n = 0
$non = '^(chrome|msedge|firefox|opera|opera_gx|brave|vivaldi|samsunginternet|iexplore|explorer|searchhost|startmenuexperiencehost|shellexperiencehost|textinputhost|lockapp|screenclippinghost|snippingtool|applicationframehost|electron|vlc|mpv|mpc-hc64|mpc-be64|potplayermini64|wmplayer|microsoft\.media\.player|video\.ui|netflix|disneyplus|powerpnt|obs64|discord|code|windowsterminal|parsecd|anydesk|blender|photoshop|mstsc)$'
while (Get-Process -Id $parent -ErrorAction SilentlyContinue) {
  $e = [J]::Etat(); $nom = ''; try { $nom = (Get-Process -Id $e[0] -ErrorAction Stop).ProcessName } catch {}
  $jeu = $nom -and ($nom -notmatch $non) -and ($e[1] -eq 1 -or $e[2] -eq 3); if ($jeu) { $n++ } else { $n = 0 }
  $x = if ($n -ge 2) { "1 $nom" } elseif ($n -eq 1 -and $dernier) { $dernier } else { '0' }
  if ($x -ne $dernier) { $dernier = $x; [Console]::Out.WriteLine($x); [Console]::Out.Flush() }
  Start-Sleep -Milliseconds 2500
}
