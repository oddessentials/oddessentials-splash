module.exports = {
  branches: ["main"],

  plugins: [
    "@semantic-release/commit-analyzer",      // reads feat:/fix:/breaking changes
    "@semantic-release/release-notes-generator",
    "@semantic-release/changelog",            // updates CHANGELOG.md
    "@semantic-release/npm",                  // bumps version in package.json
    [
      "@semantic-release/git",
      {
        assets: ["CHANGELOG.md", "package.json"],
        message:
          "chore(release): ${nextRelease.version} [skip ci]\n\n${nextRelease.notes}"
      }
    ],
    "@semantic-release/github"                // creates GitHub release
  ]
};
