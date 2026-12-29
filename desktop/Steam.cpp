// Built only by --steam against the developer's Steamworks SDK.
#include <steam/steam_api.h>
#include "UnlockQueue.h"
#include "achievements.h"

class Client {
    CSteamID account;
    UnlockQueue unlocks;
    bool overlay = false;
    STEAM_CALLBACK(Client, onStore, UserStatsStored_t);
    STEAM_CALLBACK(Client, onOverlay, GameOverlayActivated_t);
public:
    explicit Client(CSteamID id) : account(id) {}
    void queue(const char* name) {
        if (allowed.count(name)) unlocks.queue(name);
    }
    int tick() {
        SteamAPI_RunCallbacks();
        if (!SteamUser() || SteamUser()->GetSteamID() != account) return -1;
        if (auto stats = SteamUserStats()) unlocks.pump(*stats);
        return overlay ? 1 : 0;
    }
};
void Client::onOverlay(GameOverlayActivated_t* event) { overlay = event->m_bActive != 0; }
void Client::onStore(UserStatsStored_t* event) {
    if (event->m_nGameID != KITEWAKE_APP_ID) return;
    unlocks.stored(event->m_eResult == k_EResultOK);
}

static Client* client = nullptr;
#define API extern "C" __declspec(dllexport)
API unsigned long long Connect() {
    if (!SteamAPI_Init()) return 0;
    if (!SteamUtils() || SteamUtils()->GetAppID() != KITEWAKE_APP_ID ||
        !SteamUser() || !SteamUser()->GetSteamID().IsValid()) {
        SteamAPI_Shutdown();
        return 0;
    }
    auto id = SteamUser()->GetSteamID();
    client = new Client(id);
    return id.ConvertToUint64();
}
API void Earn(const char* name) { if (client && name) client->queue(name); }
API int Pump() { return client ? client->tick() : 0; }
API void Disconnect() {
    if (client) {
        client->tick();
        delete client;
        client = nullptr;
        SteamAPI_Shutdown();
    }
}
