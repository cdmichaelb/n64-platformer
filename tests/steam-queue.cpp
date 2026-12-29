// Run with MSVC in a developer shell, no Steam account or SDK required.
#include "../desktop/UnlockQueue.h"
#include <cassert>

struct FakeStats {
    int stores = 0, sets = 0;
    bool available = true, accepting = true;
    std::set<std::string> earned{"flight"};
    bool GetAchievement(const char* id, bool* value) {
        *value = earned.count(id) != 0;
        return available;
    }
    bool SetAchievement(const char* id) {
        if (!available) return false;
        ++sets;
        earned.insert(id);
        return true;
    }
    bool StoreStats() { ++stores; return accepting; }
};

int main() {
    using namespace std::chrono;
    auto start = steady_clock::now();
    UnlockQueue queue;
    FakeStats stats;
    queue.queue("flight");
    queue.pump(stats,start);
    assert(!stats.sets && !stats.stores);
    queue.queue("sky");
    queue.queue("sky");
    stats.available = false;
    queue.pump(stats,start);
    assert(!stats.stores);
    stats.available = true;
    stats.accepting = false;
    queue.pump(stats,start+seconds(31));
    assert(stats.stores == 1);
    stats.accepting = true;
    queue.pump(stats,start+seconds(32));
    assert(stats.stores == 1);
    queue.pump(stats,start+seconds(62));
    assert(stats.stores == 2);
    queue.stored(false);
    queue.pump(stats,start+seconds(93));
    assert(stats.stores == 3);
    queue.pump(stats,start+seconds(124)); // No callback arrived.
    assert(stats.stores == 4);
    queue.queue("world");
    queue.stored(true);
    queue.pump(stats,start+seconds(125));
    assert(stats.stores == 5 && stats.sets == 5 && stats.earned.count("world"));
    queue.stored(true);
    queue.pump(stats,start+seconds(200));
    assert(stats.stores == 5);
}
