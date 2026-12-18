let version = 0;

export const markDataChanged = () => { version += 1; };
export const getDataVersion = () => version;
