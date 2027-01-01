export const VEHICLE_GENERATIONS = Object.freeze(["GEN1", "GEN2", "GEN3"]);

export const VEHICLE_GENERATION_LABELS = Object.freeze({
  GEN1: "Gen 1",
  GEN2: "Gen 2",
  GEN3: "Gen 3",
});

export const VEHICLE_MODEL_LABELS = Object.freeze({
  S1: "S1",
  S1_PRO: "S1 Pro",
  S1_X: "S1 X",
  S1_X_PLUS: "S1 X+",
});

export const GENERATION_MODELS = Object.freeze({
  GEN1: Object.freeze(["S1", "S1_PRO"]),
  GEN2: Object.freeze(["S1_X", "S1_X_PLUS", "S1_PRO"]),
  GEN3: Object.freeze(["S1_X", "S1_X_PLUS", "S1_PRO"]),
});

export const UNIVERSAL_COMPATIBILITY = "UNIVERSAL";

export const COMPATIBILITY_VALUES = Object.freeze([
  ...VEHICLE_GENERATIONS.flatMap((gen) =>
    GENERATION_MODELS[gen].map((model) => `${gen}_${model}`)
  ),
  UNIVERSAL_COMPATIBILITY,
]);

export function getCompatibilityKey(generation, model) {
  return `${generation}_${model}`;
}

export function getModelsForGeneration(generation) {
  return GENERATION_MODELS[generation] || [];
}

export function isValidGenerationModel(generation, model) {
  return getModelsForGeneration(generation).includes(model);
}

export function parseCompatibilityKey(key) {
  if (!key || key === UNIVERSAL_COMPATIBILITY) {
    return null;
  }
  for (const gen of VEHICLE_GENERATIONS) {
    const prefix = `${gen}_`;
    if (key.startsWith(prefix)) {
      const model = key.slice(prefix.length);
      if (GENERATION_MODELS[gen].includes(model)) {
        return { generation: gen, model };
      }
    }
  }
  return null;
}

/**
 * Groups compatibility keys by generation without merging models across generations.
 * Returns [{ generation, label, models: [{ key, model, label }] }] or isUniversal: true.
 */
export function groupCompatibilityByGeneration(compatibility) {
  const list = Array.isArray(compatibility) ? compatibility : [];
  if (list.length === 0) {
    return { isUniversal: false, isEmpty: true, groups: [] };
  }
  if (list.includes(UNIVERSAL_COMPATIBILITY)) {
    return { isUniversal: true, isEmpty: false, groups: [] };
  }

  const keySet = new Set(list);
  const groups = [];

  for (const gen of VEHICLE_GENERATIONS) {
    const models = GENERATION_MODELS[gen]
      .map((model) => ({
        key: getCompatibilityKey(gen, model),
        model,
        label: VEHICLE_MODEL_LABELS[model] || model,
      }))
      .filter((item) => keySet.has(item.key));

    if (models.length > 0) {
      groups.push({
        generation: gen,
        label: VEHICLE_GENERATION_LABELS[gen] || gen,
        models,
      });
    }
  }

  return {
    isUniversal: false,
    isEmpty: groups.length === 0,
    groups,
  };
}

/**
 * Formats an appointment's vehicle label using generation + model, or legacy vehicleType + model.
 */
export function formatAppointmentVehicle(appt) {
  if (!appt) return "—";
  if (appt.generation && VEHICLE_GENERATION_LABELS[appt.generation]) {
    const genLabel = VEHICLE_GENERATION_LABELS[appt.generation];
    const modelLabel = VEHICLE_MODEL_LABELS[appt.model] || appt.model || "";
    return modelLabel ? `${genLabel} · ${modelLabel}` : genLabel;
  }
  if (appt.vehicleType === "OLA_S1") {
    return appt.model ? `Legacy (${appt.model})` : "Legacy OLA_S1";
  }
  if (appt.vehicleType === "EV_RICKSHAW") {
    return appt.model ? `Legacy EV Rickshaw (${appt.model})` : "Legacy EV Rickshaw";
  }
  return appt.model || "—";
}
