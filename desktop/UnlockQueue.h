#pragma once
#include <chrono>
#include <set>
#include <string>

// Keep unconfirmed IDs until StoreStats succeeds. After SetAchievement,
// GetAchievement alone only proves the change exists in the client cache.
class UnlockQueue {
    using Clock = std::chrono::steady_clock;
    std::set<std::string> pending, storing, unconfirmed;
    Clock::time_point retry{}, deadline{};
public:
    void queue(const std::string& id) { pending.insert(id); }

    void stored(bool success) {
        if (success) {
            for (const auto& id : storing) {
                pending.erase(id);
                unconfirmed.erase(id);
            }
            retry = {};
        }
        storing.clear();
    }

    template<class Stats>
    void pump(Stats& stats, Clock::time_point now = Clock::now()) {
        if (pending.empty()) return;
        if (!storing.empty() && now >= deadline) storing.clear();
        if (!storing.empty() || now < retry) return;
        retry = now + std::chrono::seconds(30);
        for (auto it = pending.begin(); it != pending.end();) {
            const auto& id = *it;
            bool earned = false;
            if (!unconfirmed.count(id) && stats.GetAchievement(id.c_str(), &earned) && earned) {
                it = pending.erase(it);
                continue;
            }
            if (stats.SetAchievement(id.c_str())) {
                storing.insert(id);
                unconfirmed.insert(id);
            }
            ++it;
        }
        if (pending.empty()) retry = {};
        if (!storing.empty()) {
            deadline = now + std::chrono::seconds(20);
            if (!stats.StoreStats()) storing.clear();
        }
    }
};
