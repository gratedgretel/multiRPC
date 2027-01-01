import { definePluginSettings } from "@api/Settings";
import { ModalCloseButton, ModalContent, ModalFooter, ModalHeader, ModalRoot, ModalSize, openModal } from "@utils/modal";
import definePlugin, { OptionType } from "@utils/types";
import { ApplicationAssetUtils, Button, FluxDispatcher, Forms, React, Select, TextArea, TextInput } from "@webpack/common";

interface RpcEntry {
    application_id: string;
    name: string;
    type?: number; // 0 = Playing, 1 = Streaming, 2 = Listening, 3 = Watching, 5 = Competing
    details?: string;
    state?: string;
    large_image?: string;
    large_text?: string;
    small_image?: string;
    small_text?: string;
    start_timestamp?: number | "now"; // Unix ms or "now" for live elapsed timer
    end_timestamp?: number; // Optional Unix ms for countdown timer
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

const DEFAULT_PRESETS = JSON.stringify({
    Default: JSON.parse(DEFAULT_RPCS)
});

function loadPresets(): Record<string, RpcEntry[]> {
    try {
        const parsed = JSON.parse(settings.store.presets);
        if (parsed && typeof parsed === "object" && !Array.isArray(parsed) && Object.keys(parsed).length > 0) {
            return parsed;
        }
    } catch {
        // Fallback below
    }
    return { Default: JSON.parse(DEFAULT_RPCS) };
}

function JsonEditorModal({ modalProps }: { modalProps: any; }) {
    const [presets, setPresets] = React.useState<Record<string, RpcEntry[]>>(loadPresets);
    const [activePreset, setActivePreset] = React.useState<string>(() => {
        const loaded = loadPresets();
        return loaded[settings.store.activePreset] ? settings.store.activePreset : Object.keys(loaded)[0];
    });
    const [value, setValue] = React.useState<string>(() => {
        const loaded = loadPresets();
        const current = loaded[settings.store.activePreset] ? settings.store.activePreset : Object.keys(loaded)[0];
        return JSON.stringify(loaded[current], null, 2);
    });
    const [newPresetName, setNewPresetName] = React.useState("");
    const [error, setError] = React.useState<string | null>(null);

    const parseCurrentJson = (): RpcEntry[] | null => {
        try {
            const parsed = JSON.parse(value);
            if (!Array.isArray(parsed)) {
                setError("Root JSON value must be an array [ ... ] of RPC objects.");
                return null;
            }
            return parsed;
        } catch (e: any) {
            setError(e?.message || "Invalid JSON syntax.");
            return null;
        }
    };

    const handleFormat = () => {
        const parsed = parseCurrentJson();
        if (!parsed) return;
        setValue(JSON.stringify(parsed, null, 2));
        setError(null);
    };

    const handleSelectPreset = (name: string) => {
        if (!presets[name]) return;
        setActivePreset(name);
        setValue(JSON.stringify(presets[name], null, 2));
        setError(null);
    };

    const handleCreatePreset = () => {
        const trimmed = newPresetName.trim();
        if (!trimmed) {
            setError("Enter a name for the new preset first.");
            return;
        }
        const parsed = parseCurrentJson();
        if (!parsed) return;

        const updated = { ...presets, [trimmed]: parsed };
        setPresets(updated);
        setActivePreset(trimmed);
        setNewPresetName("");
        setError(null);
    };

    const handleDeletePreset = () => {
        const keys = Object.keys(presets);
        if (keys.length <= 1) {
            setError("You must keep at least one preset.");
            return;
        }
        const updated = { ...presets };
        delete updated[activePreset];
        const nextPreset = Object.keys(updated)[0];
        setPresets(updated);
        setActivePreset(nextPreset);
        setValue(JSON.stringify(updated[nextPreset], null, 2));
        setError(null);
    };

    const handleSave = () => {
        const parsed = parseCurrentJson();
        if (!parsed) return;

        const updatedPresets = { ...presets, [activePreset]: parsed };
        const formatted = JSON.stringify(parsed, null, 2);

        settings.store.presets = JSON.stringify(updatedPresets);
        settings.store.activePreset = activePreset;
        settings.store.rpcList = formatted;

        applyRpcs();
        modalProps.onClose();
    };

    const presetOptions = Object.keys(presets).map(name => ({
        label: name,
        value: name
    }));

    return (
        <ModalRoot {...modalProps} size={ModalSize.LARGE}>
            <ModalHeader>
                <Forms.FormTitle tag="h4" style={{ margin: 0 }}>
                    multiRPC Editor & Presets
                </Forms.FormTitle>
                <ModalCloseButton onClick={modalProps.onClose} />
            </ModalHeader>

            <ModalContent style={{ paddingTop: "12px", paddingBottom: "12px" }}>
                <div style={{ display: "flex", gap: "8px", alignItems: "center", marginBottom: "10px" }}>
                    <div style={{ flex: 1 }}>
                        <Select
                            options={presetOptions}
                            select={handleSelectPreset}
                            isSelected={(v: string) => v === activePreset}
                            serialize={(v: string) => v}
                        />
                    </div>
                    <Button
                        color={Button.Colors.RED}
                        look={Button.Looks.OUTLINED}
                        size={Button.Sizes.SMALL}
                        onClick={handleDeletePreset}
                        disabled={Object.keys(presets).length <= 1}
                    >
                        Delete Preset
                    </Button>
                </div>

                <div style={{ display: "flex", gap: "8px", alignItems: "center", marginBottom: "12px" }}>
                    <div style={{ flex: 1 }}>
                        <TextInput
                            placeholder="New preset name (e.g., Gaming, AFK)..."
                            value={newPresetName}
                            onChange={setNewPresetName}
                        />
                    </div>
                    <Button
                        color={Button.Colors.GREEN}
                        size={Button.Sizes.SMALL}
                        onClick={handleCreatePreset}
                    >
                        Save As New Preset
                    </Button>
                </div>

                <TextArea
                    value={value}
                    onChange={(newValue: string) => {
                        setValue(newValue);
                        if (error) setError(null);
                    }}
                    rows={16}
                    spellCheck={false}
                    style={{
                        fontFamily: "var(--font-code)",
                        fontSize: "13px",
                        lineHeight: "1.4"
                    }}
                />

                {error && (
                    <Forms.FormText style={{ color: "var(--text-danger)", marginTop: "8px" }}>
                        Error: {error}
                    </Forms.FormText>
                )}
            </ModalContent>

            <ModalFooter style={{ justifyContent: "space-between" }}>
                <Button
                    color={Button.Colors.PRIMARY}
                    look={Button.Looks.OUTLINED}
                    onClick={handleFormat}
                >
                    Format JSON
                </Button>

                <div style={{ display: "flex", gap: "8px" }}>
                    <Button
                        color={Button.Colors.PRIMARY}
                        look={Button.Looks.LINK}
                        onClick={modalProps.onClose}
                    >
                        Cancel
                    </Button>
                    <Button color={Button.Colors.BRAND} onClick={handleSave}>
                        Save & Apply
                    </Button>
                </div>
            </ModalFooter>
        </ModalRoot>
    );
}

const settings = definePluginSettings({
    openEditor: {
        type: OptionType.COMPONENT,
        description: "Open the multiline JSON editor and manage saved RPC presets.",
        component: () => (
            <Button
                onClick={() => openModal(props => <JsonEditorModal modalProps={props} />)}
            >
                Open multiRPC Editor
            </Button>
        )
    },
    activePreset: {
        type: OptionType.STRING,
        description: "Currently active preset name.",
        default: "Default",
        hidden: true
    },
    presets: {
        type: OptionType.STRING,
        description: "Saved JSON presets map.",
        default: DEFAULT_PRESETS,
        hidden: true
    },
    rpcList: {
        type: OptionType.STRING,
        description: "Active JSON array of RPC objects.",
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
        console.error("[multiRPC] Invalid JSON in settings:", e);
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
    description: "Display multiple Rich Presence cards simultaneously with external images, timers, and presets.",
    authors: [{ name: "hasssledhansel / gratedgretel", id: 197007859n }],
    settings,

    start() {
        applyRpcs();
    },

    stop() {
        clearRpcs();
    }
});
