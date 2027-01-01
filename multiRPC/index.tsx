import { definePluginSettings } from "@api/Settings";
import { BaseText } from "@components/BaseText";
import { Button } from "@components/Button";
import { ModalCloseButton, ModalContent, ModalFooter, ModalHeader, ModalRoot, ModalSize, openModal } from "@utils/modal";
import definePlugin, { OptionType } from "@utils/types";
import { ApplicationAssetUtils, FluxDispatcher, React, Select, TextArea, TextInput } from "@webpack/common";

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
        name: "first activity",
        type: 0,
        details: "top card details",
        state: "top card state",
        large_image: "https://imgur.com",
        large_text: "large hover text 1",
        small_image: "https://imgur.com",
        small_text: "small hover text 1",
        start_timestamp: "now"
    },
    {
        application_id: "2222222222222222222",
        name: "second activity",
        type: 2,
        details: "bottom card details",
        state: "bottom card state",
        large_image: "https://imgur.com",
        large_text: "large hover text 2",
        small_image: "https://imgur.com",
        small_text: "small hover text 2",
        start_timestamp: "now"
    }
], null, 2);

const DEFAULT_PRESETS = JSON.stringify({
    default: JSON.parse(DEFAULT_RPCS)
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
    return { default: JSON.parse(DEFAULT_RPCS) };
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
                setError("root json value must be an array [ ... ] of rpc objects.");
                return null;
            }
            return parsed;
        } catch (e: any) {
            setError(e?.message || "invalid json syntax.");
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
            setError("enter a name for the new preset first.");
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
            setError("you must keep at least one preset.");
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
                <BaseText size="lg" weight="semibold" style={{ margin: 0, flexGrow: 1 }}>
                    multiRPC editor & presets
                </BaseText>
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
                        variant="dangerSecondary"
                        size="small"
                        onClick={handleDeletePreset}
                        disabled={Object.keys(presets).length <= 1}
                    >
                        delete preset
                    </Button>
                </div>

                <div style={{ display: "flex", gap: "8px", alignItems: "center", marginBottom: "12px" }}>
                    <div style={{ flex: 1 }}>
                        <TextInput
                            placeholder="new preset name (e.g., gaming, afk, etc)"
                            value={newPresetName}
                            onChange={setNewPresetName}
                        />
                    </div>
                    <Button
                        variant="positive"
                        size="small"
                        onClick={handleCreatePreset}
                    >
                        save as new preset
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
                    <BaseText size="sm" style={{ color: "var(--text-danger)", marginTop: "8px" }}>
                        error: {error}
                    </BaseText>
                )}
            </ModalContent>

            <ModalFooter style={{ justifyContent: "space-between" }}>
                <Button
                    variant="secondary"
                    onClick={handleFormat}
                >
                    format json
                </Button>

                <div style={{ display: "flex", gap: "8px" }}>
                    <Button
                        variant="secondary"
                        onClick={modalProps.onClose}
                    >
                        cancel
                    </Button>
                    <Button variant="primary" onClick={handleSave}>
                        save & apply
                    </Button>
                </div>
            </ModalFooter>
        </ModalRoot>
    );
}

const settings = definePluginSettings({
    openEditor: {
        type: OptionType.COMPONENT,
        description: "open json editor and manage saved rpc presets.",
        component: () => (
            <Button
                onClick={() => openModal(props => <JsonEditorModal modalProps={props} />)}
            >
                open multiRPC editor
            </Button>
        )
    },
    activePreset: {
        type: OptionType.STRING,
        description: "currently active preset name.",
        default: "default",
        hidden: true
    },
    presets: {
        type: OptionType.STRING,
        description: "saved json presets map.",
        default: DEFAULT_PRESETS,
        hidden: true
    },
    rpcList: {
        type: OptionType.STRING,
        description: "active json array of rpc objects.",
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
        console.error(`[multiRPC] failed to resolve asset "${key}" for app ${appId}:`, e);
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

    const validEntries = parsed.filter(rpc => rpc && rpc.application_id && rpc.name);
    const now = Date.now();

    const preparedActivities = await Promise.all(
        validEntries.map(async rpc => {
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

            return { appId: rpc.application_id, activity };
        })
    );

    for (const { appId, activity } of preparedActivities) {
        FluxDispatcher.dispatch({
            type: "LOCAL_ACTIVITY_UPDATE",
            activity,
            socketId: `multiRPC-${appId}`
        });

        activeAppIds.push(appId);
    }
}

export default definePlugin({
    name: "multiRPC",
    description: "why have 1 rpc when you can have more?",
    authors: [{ name: "hasssledhansel / gratedgretel", id: 197007859n }],
    settings,

    start() {
        applyRpcs();
    },

    stop() {
        clearRpcs();
    }
});
