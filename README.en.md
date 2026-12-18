# YSYX-Margin

[中文说明](README.md) · v7.4.1 · Maintained by bluesky2637

An independent extension for readers of the [YSYX course notes](https://ysyx.oscc.cc/docs/). The interface is in Chinese. Write in either margin, insert a collapsible notebook between paragraphs, paste images, highlight code, sketch and review vocabulary. This project has no official affiliation with YSYX.

![A vocabulary note, an inline C code block and a margin note on a local example page](docs/preview.png)

## Build and load

Use Node.js 22 or 24 with npm.

```sh
npm ci
npm run check
npm test
npm run package
```

In desktop Chrome or Edge, open the extensions manager, enable developer mode and load the unpacked folder **dist/YSYX-Margin**. It contains both manifest.json and margin.js. You can also extract the extension ZIP from dist and use the folder inside it.

Choose a dedicated writable notes folder outside this repository. Editing starts after verification. Refresh a YSYX lecture and double-click a margin or choose **留白** to insert space under a paragraph. Before upgrading, verify the folder backup and export a separate ZIP. Keep your current extension directory and browser profile. Avoid concurrent writes from different devices.

## Data and credits

Notes and unencrypted backups stay in your browser profile and chosen folder. The Cambridge action sends a search word to the dictionary site. Speech may use a network voice. See [privacy and permissions](PRIVACY.md) in Chinese.

Original project code is under the [MIT license](LICENSE). Retain [third-party licenses](THIRD-PARTY.txt), [Dexie attribution](NOTICE) and the [ECDICT notice](src/modules/vocabulary/NOTICE.txt). Do not include course solutions or personal backups in contributions.
