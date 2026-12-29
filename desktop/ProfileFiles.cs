using System;
using System.IO;
using System.Text;
using System.Runtime.InteropServices;

// Only this dispatch interface is visible to the bundled game. Never accept
// a path, account number, script or arbitrary filename from web content.
[ComVisible(true), InterfaceType(ComInterfaceType.InterfaceIsIDispatch)]
public interface IProfileFiles {
    string Account();
    bool IsGuestFallback();
    bool IsFullscreen();
    bool IsHandheld();
    string Read(string key);
    void Write(string key, string data);
    void Remove(string key);
}

[ComVisible(true), ClassInterface(ClassInterfaceType.None), ComDefaultInterface(typeof(IProfileFiles))]
public sealed class ProfileFiles : IProfileFiles {
    readonly string account, directory;
    readonly bool fallback;
    readonly Func<bool> fullscreen;
    internal ProfileFiles(string root, ulong steamId, bool steamBuild, Func<bool> isFullscreen) {
        account = steamId == 0 ? "guest" : steamId.ToString();
        directory = Path.Combine(root, "Profiles", account);
        fallback = steamBuild && steamId == 0;
        fullscreen = isFullscreen;
    }
    public string Account() { return account; }
    public bool IsGuestFallback() { return fallback; }
    public bool IsFullscreen() { return fullscreen(); }
    public bool IsHandheld() { return Environment.GetEnvironmentVariable("SteamDeck") == "1"; }

    string FileFor(string key) {
        switch (key) {
            case "kitewake.1": return Path.Combine(directory, "progress.json");
            case "kitewake.1.backup": return Path.Combine(directory, "backup.json");
            case "kitewake.1.previous": return Path.Combine(directory, "previous.json");
            case "settings": return Path.Combine(directory, "settings.json");
            default: throw new ArgumentException("Unknown save slot");
        }
    }

    public string Read(string key) {
        var path = FileFor(key);
        try {
            if (new FileInfo(path).Length > 1024 * 1024) return "!oversize";
            return File.ReadAllText(path, Encoding.UTF8);
        } catch (FileNotFoundException) { return null; }
          catch (DirectoryNotFoundException) { return null; }
    }
    public void Remove(string key) {
        if (key != "kitewake.1.previous" && key != "kitewake.1.backup")
            throw new ArgumentException("Only backup slots may be cleared");
        try { File.Delete(FileFor(key)); } catch (DirectoryNotFoundException) {}
    }
    public void Write(string key, string data) {
        if (String.IsNullOrEmpty(data) || Encoding.UTF8.GetByteCount(data) > 1024 * 1024)
            throw new ArgumentException("Invalid save size");
        if (Read(key) != data) AtomicWrite(FileFor(key), data);
    }
    internal static void AtomicWrite(string path, string data) {
        Directory.CreateDirectory(Path.GetDirectoryName(path));
        string temp = path + ".tmp";
        var bytes = Encoding.UTF8.GetBytes(data);
        // Flush before the same-directory replacement. A crash can leave a
        // staging file but cannot truncate the previous committed profile.
        using (var stream = new FileStream(temp, FileMode.Create, FileAccess.Write, FileShare.None)) {
            stream.Write(bytes, 0, bytes.Length);
            stream.Flush(true);
        }
        if (File.Exists(path)) File.Replace(temp, path, null);
        else File.Move(temp, path);
    }
}
