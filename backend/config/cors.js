const clientUrl = process.env.CLIENT_URL?.replace(/\/$/, "");

if (!clientUrl) {
    throw new Error("CLIENT_URL must be set in the environment");
}

const isAllowedOrigin = (origin) =>
    !origin || origin.replace(/\/$/, "") === clientUrl;

module.exports = {
    clientUrl,
    isAllowedOrigin
};
