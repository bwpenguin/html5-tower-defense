/*
 * Rebuilds the two JavaScript bundles and the self-contained build directory.
 * Run from the project root with: npm run build
 */

const fs = require("node:fs/promises");
const path = require("node:path");
const { minify } = require("terser");

const root = path.join(__dirname, "..");
const from = (...parts) => path.join(root, "src", ...parts);
const to = (...parts) => path.join(root, "build", ...parts);
const scriptTags = /^\t<script src="(js\/td[^"]*\.js)"><\/script>\r?\n/gm;

async function bundle(scripts, language) {
	const inputs = {};
	for (const script of scripts) {
		const source = script.replace("td-msg-zh.js", "td-msg-" + language + ".js");
		inputs["../src/" + source] = await fs.readFile(from(source), "utf8");
	}

	const filename = "td-pkg-" + language + "-min.js";
	const result = await minify(inputs, {
		compress: { drop_console: true },
		sourceMap: { filename, url: filename + ".map", includeSources: true }
	});

	await Promise.all([
		fs.writeFile(to(filename), result.code + "\n"),
		fs.writeFile(to(filename + ".map"), result.map)
	]);
}

async function build() {
	const template = await fs.readFile(from("td.html"), "utf8");
	const scripts = Array.from(template.matchAll(scriptTags), match => match[1]);
	if (scripts[0] !== "js/td.js" || !scripts.includes("js/td-msg-zh.js")) throw new Error("Missing game scripts in src/td.html");

	const html = template.replace(scriptTags, (tag, source) =>
		source === scripts[0] ? '\t<script src="td-pkg-zh-min.js"></script>\n' : ""
	);

	await fs.mkdir(to(), { recursive: true });
	await Promise.all([
		bundle(scripts, "zh"),
		bundle(scripts, "en"),
		fs.writeFile(to("td.html"), html),
		fs.cp(from("assets"), to("assets"), { recursive: true }),
		fs.cp(from("css"), to("css"), { recursive: true }),
		fs.copyFile(from("favicon.ico"), to("favicon.ico"))
	]);
}

build().catch(error => {
	console.error(error);
	process.exitCode = 1;
});
