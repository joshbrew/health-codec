import runtime from './haptx-rcl-fixture.mjs';
export default { ...runtime, async init() { await new Promise(resolve => setTimeout(resolve, 200)); } };
