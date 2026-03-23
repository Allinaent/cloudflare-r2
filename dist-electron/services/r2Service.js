"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.deleteImage = exports.uploadImage = exports.testConnection = void 0;
const client_s3_1 = require("@aws-sdk/client-s3");
const configService_1 = require("./configService");
const databaseService_1 = require("./databaseService");
let s3Client = null;
const initS3Client = (config) => {
    const r2Config = config || (0, configService_1.getConfig)();
    s3Client = new client_s3_1.S3Client({
        region: 'auto',
        endpoint: r2Config.endpoint,
        credentials: {
            accessKeyId: r2Config.accessKeyId,
            secretAccessKey: r2Config.secretAccessKey,
        },
    });
};
const testConnection = async (config) => {
    try {
        const testClient = new client_s3_1.S3Client({
            region: 'auto',
            endpoint: config.endpoint,
            credentials: {
                accessKeyId: config.accessKeyId,
                secretAccessKey: config.secretAccessKey,
            },
        });
        const command = new client_s3_1.HeadBucketCommand({ Bucket: config.bucket });
        await testClient.send(command);
        return true;
    }
    catch (error) {
        console.error('Connection test failed:', error);
        return false;
    }
};
exports.testConnection = testConnection;
const uploadImage = async (fileBuffer, fileName, contentType) => {
    if (!s3Client)
        initS3Client();
    const config = (0, configService_1.getConfig)();
    const key = `uploads/${Date.now()}_${fileName}`;
    const command = new client_s3_1.PutObjectCommand({
        Bucket: config.bucket,
        Key: key,
        Body: fileBuffer,
        ContentType: contentType,
        CacheControl: 'public, max-age=31536000',
    });
    await s3Client.send(command);
    let url;
    if (config.customDomain) {
        url = `${config.customDomain}/${key}`;
    }
    else {
        const endpointUrl = new URL(config.endpoint);
        url = `https://${config.bucket}.${endpointUrl.host}/${key}`;
    }
    const record = {
        fileName,
        url,
        uploadTime: new Date().toISOString(),
        fileSize: fileBuffer.length,
        key,
    };
    const recordId = (0, databaseService_1.insertRecord)(record);
    return {
        id: recordId,
        ...record,
    };
};
exports.uploadImage = uploadImage;
const deleteImage = async (key) => {
    if (!s3Client)
        initS3Client();
    const config = (0, configService_1.getConfig)();
    const command = new client_s3_1.DeleteObjectCommand({
        Bucket: config.bucket,
        Key: key,
    });
    await s3Client.send(command);
};
exports.deleteImage = deleteImage;
