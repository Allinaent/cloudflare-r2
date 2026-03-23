"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.hasConfig = exports.getConfig = exports.saveConfig = void 0;
const electron_1 = require("electron");
const fs_1 = __importDefault(require("fs"));
const path_1 = __importDefault(require("path"));
const CONFIG_FILE = 'r2-config.json';
let configPath = null;
const getConfigPath = () => {
    if (!configPath) {
        configPath = path_1.default.join(electron_1.app.getPath('userData'), CONFIG_FILE);
    }
    return configPath;
};
const simpleEncrypt = (text, key) => {
    let result = '';
    for (let i = 0; i < text.length; i++) {
        result += String.fromCharCode(text.charCodeAt(i) ^ key.charCodeAt(i % key.length));
    }
    return Buffer.from(result).toString('base64');
};
const simpleDecrypt = (encrypted, key) => {
    const buf = Buffer.from(encrypted, 'base64').toString();
    let result = '';
    for (let i = 0; i < buf.length; i++) {
        result += String.fromCharCode(buf.charCodeAt(i) ^ key.charCodeAt(i % key.length));
    }
    return result;
};
const ENCRYPTION_KEY = 'r2-client-encryption-key-2024';
const saveConfig = (config) => {
    const configData = JSON.stringify(config);
    const encrypted = simpleEncrypt(configData, ENCRYPTION_KEY);
    fs_1.default.writeFileSync(getConfigPath(), encrypted, 'utf8');
};
exports.saveConfig = saveConfig;
const getConfig = () => {
    const defaultConfig = {
        accessKeyId: '',
        secretAccessKey: '',
        endpoint: '',
        bucket: '',
        customDomain: '',
    };
    try {
        if (fs_1.default.existsSync(getConfigPath())) {
            const encrypted = fs_1.default.readFileSync(getConfigPath(), 'utf8');
            const decrypted = simpleDecrypt(encrypted, ENCRYPTION_KEY);
            return JSON.parse(decrypted);
        }
    }
    catch (error) {
        console.error('Error reading config:', error);
    }
    return defaultConfig;
};
exports.getConfig = getConfig;
const hasConfig = () => {
    const config = (0, exports.getConfig)();
    return !!(config.accessKeyId && config.secretAccessKey && config.endpoint && config.bucket);
};
exports.hasConfig = hasConfig;
