import { definePluginSettings } from "@api/Settings";
import definePlugin, { OptionType } from "@utils/types";
import { ApplicationAssetUtils, FluxDispatcher } from "@webpack/common";

interface RpcEntry {
    application_id: string;
    name: string;
    type?: number; // 0 = playing, 1 = streaming, 2 = listening, 3 = watching, 5 = competing
    details?: string;
    state?: string;
    large_image?: string;
    large_text?: string;
    small_image?: string;
    small_text?: string;
    start_timestamp?: number | "now"; 
    end_timestamp?: number; 
    buttons?: { label: string; url: string; }[];
}

const DEFAULT_RPCS = JSON.stringify([
    {
        application_id: "1111111111111111111",
        name: "First Activity",
        type: 0,
        details: "Top card details",
        state: "Top card state",
        large_image: "https://imgur.com",
        large_text: "Hover text 1",
        start_timestamp: "now"
    },
    {
        application_id: "2222222222222222222",
        name: "Second Activity",
        type: 2,
        details: "Bottom card details",
        state: "Bottom card state",
        large_image: "https://imgur.com",
        large_text: "Hover text 2",
        start_timestamp: "now"
    }
], null, 2);

const settings = definePluginSettings({
    rpcList: {
        type: OptionType.STRING,
        description: "json array of rpc objects. each must have a diff application_id.",
        default: DEFAULT_RPCS,
        onChange: () => applyRpcs()
    }
});

let activeAppIds: string[] = [];

async function resolveAsset(appId: string, key?: string): Promise<string | undefined> {
    if (!key) return undefined;
    try {
        const ids = await ApplicationAssetUtils.fetchAssetIds(appId, [key]);
        return ids[0];
    } catch (e) {
        console.error(`[multiRPC] Failed to resolve asset "${key}" for app ${appId}:`, e);
        return key;
    }
}

function clearRpcs() {
    for (const appId of activeAppIds) {
        FluxDispatcher.dispatch({
            type: "LOCAL_ACTIVITY_UPDATE",
            activity: null,
            socketId: `multiRPC-${appId}`
        });
    }
    activeAppIds = [];
}

async function applyRpcs() {
    clearRpcs();

    let parsed: RpcEntry[] = [];
    try {
        parsed = JSON.parse(settings.store.rpcList);
        if (!Array.isArray(parsed)) return;
    } catch (e) {
        console.error("[multiRPC] invalid json in settings:", e);
        return;
    }

    const now = Date.now();

    for (const rpc of parsed) {
        if (!rpc.application_id || !rpc.name) continue;

        const [largeImageId, smallImageId] = await Promise.all([
            resolveAsset(rpc.application_id, rpc.large_image),
            resolveAsset(rpc.application_id, rpc.small_image)
        ]);

        const assets: Record<string, string> = {};
        if (largeImageId) assets.large_image = largeImageId;
        if (rpc.large_text) assets.large_text = rpc.large_text;
        if (smallImageId) assets.small_image = smallImageId;
        if (rpc.small_text) assets.small_text = rpc.small_text;

        const timestamps: Record<string, number> = {};
        if (rpc.start_timestamp === "now") {
            timestamps.start = now;
        } else if (typeof rpc.start_timestamp === "number") {
            timestamps.start = rpc.start_timestamp;
        }
        if (typeof rpc.end_timestamp === "number") {
            timestamps.end = rpc.end_timestamp;
        }

        const activity: Record<string, any> = {
            application_id: rpc.application_id,
            name: rpc.name,
            type: rpc.type ?? 0,
            details: rpc.details,
            state: rpc.state,
            assets: Object.keys(assets).length > 0 ? assets : undefined,
            timestamps: Object.keys(timestamps).length > 0 ? timestamps : undefined
        };

        if (rpc.buttons && rpc.buttons.length > 0) {
            activity.buttons = rpc.buttons.map(b => b.label);
            activity.metadata = {
                button_urls: rpc.buttons.map(b => b.url)
            };
        }

        FluxDispatcher.dispatch({
            type: "LOCAL_ACTIVITY_UPDATE",
            activity,
            socketId: `multiRPC-${rpc.application_id}`
        });

        activeAppIds.push(rpc.application_id);
    }
}

export default definePlugin({
    name: "multiRPC",
    description: "why have 1 rpc when you can have more?",
    authors: [{ name: "hasssledhansel / gratedgretel", id: 197007859n‎ }],
    settings,

    start() {
        applyRpcs();
    },

    stop() {
        clearRpcs();
    }
});
