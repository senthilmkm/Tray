const { withEntitlementsPlist } = require("expo/config-plugins");

function withTrayAttest(config) {
  return withEntitlementsPlist(config, (config) => {
    config.modResults["com.apple.developer.devicecheck.appattest-environment"] = "production";
    return config;
  });
}

module.exports = withTrayAttest;
