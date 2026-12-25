// Browser and lab share this file. The returned ID is unchanged.
globalThis.forxDiagnostic = function (id) {
  if (typeof id !== 'string' || !id.length || id.length > 64 || /[^a-zA-Z0-9_.-]/.test(id)) return null;
  return {id, plainText:'\u2066'+id+'\u2069', direction:'ltr'};
};
