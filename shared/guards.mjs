/* shared/guards.mjs — plain-data checks used by every module layer. Map: docs/index.md */
const own=(object,key)=>Object.hasOwn(object,key);
const dictionary=value=>value!==null&&typeof value==='object'&&!Array.isArray(value);

export {own, dictionary};
