'use strict';

const { vehicleValues } = require('./rf-original-values.json');
const vehiclePath = /^ssl\/autogen_designer_wizard\/trucks\/(?:base\/)?([^/]+)\/\1\.cls$/i;

function forEntry(name) {
  const clean = String(name).toLowerCase();
  return Object.hasOwn(vehicleValues, clean) ? vehicleValues[clean] : undefined;
}

function forId(id) {
  const entry = String(id).split('::').at(-1);
  return vehiclePath.test(entry) ? forEntry(entry) : undefined;
}

function isVehicle(name) {
  return vehiclePath.test(name);
}

function within(value, minimum, maximum) {
  return Number.isFinite(value) && value >= (minimum ?? -Infinity) && value <= (maximum ?? Infinity);
}

function variantValue(raw, rounded, minimum, maximum) {
  const epsilon = 4 * Number.EPSILON * Math.max(Math.abs(raw), Number.MIN_VALUE);
  if (!within(raw, minimum === undefined ? undefined : minimum - epsilon, maximum === undefined ? undefined : maximum + epsilon)) return raw;
  return Math.max(minimum ?? -Infinity, Math.min(maximum ?? Infinity, rounded));
}

module.exports = { forEntry, forId, isVehicle, within, variantValue };
