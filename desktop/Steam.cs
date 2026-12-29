using System;
using System.Runtime.InteropServices;

static class Steam {
#if STEAM
    internal const bool Enabled = true;
    [DllImport("KitewakeSteam.dll")] static extern ulong Connect();
    [DllImport("KitewakeSteam.dll")] static extern void Earn(string id);
    [DllImport("KitewakeSteam.dll")] static extern int Pump();
    [DllImport("KitewakeSteam.dll")] static extern void Disconnect();

    static bool connected;
    internal static ulong Start() {
        try {
            var account = Connect();
            connected = account != 0;
            return account;
        } catch (DllNotFoundException) { return 0; }
          catch (EntryPointNotFoundException) { return 0; }
          catch (BadImageFormatException) { return 0; }
    }
    internal static int Tick() { return connected ? Pump() : 0; }
    internal static void Queue(string ids) {
        if (connected && ids.Length <= 2048)
            foreach (string id in ids.Split(',')) Earn(id);
    }
    internal static void Stop() { if (connected) Disconnect(); }
#else
    internal const bool Enabled = false;
    internal static ulong Start() { return 0; }
    internal static int Tick() { return 0; }
    internal static void Queue(string ids) {}
    internal static void Stop() {}
#endif
}
