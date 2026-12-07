/*
 * Rebuilds the publishable directory and a standalone offline HTML file.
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
	return result.code;
}

async function standalone(html, bundledCode) {
	const css = await fs.readFile(from("css", "c.css"), "utf8");
	const images = new Map();
	for (const [, url] of css.matchAll(/url\("([^"]+)"\)/g)) {
		if (!/^\.\.\/assets\/[\w.-]+\.webp$/.test(url)) {
			throw new Error("Unsupported standalone CSS asset: " + url);
		}
		const image = await fs.readFile(from("assets", path.basename(url)));
		images.set(url, "data:image/webp;base64," + image.toString("base64"));
	}
	const styles = css.replace(/url\("([^"]+)"\)/g, (match, url) => 'url("' + images.get(url) + '")');
	const favicon = (await fs.readFile(from("favicon.ico"))).toString("base64");
	const code = bundledCode.replace(/\n\/\/# sourceMappingURL=[^\r\n]*$/, "").replace(/<\/script/gi, "<\\/script");
	const stylesheet = '<link href="css/c.css" rel="stylesheet">';
	const script = '<script src="td-pkg-zh-min.js"></script>';
	if (!html.includes(stylesheet) || !html.includes(script)) {
		throw new Error("Missing stylesheet or script in the standalone template");
	}
	return pageTitle(html, "手机版").replace(stylesheet, () => '<link rel="icon" href="data:image/x-icon;base64,' + favicon + '">\n\t<style>\n' + styles + '\n\t</style>')
		.replace(script, () => "<script>\n" + code + "\n\t</script>");
}

function pageTitle(html, edition) {
	return html.replace(/<title>[^<]*<\/title>/, () => "<title>林地防线 · " + edition + "</title>");
}

async function build() {
	const template = await fs.readFile(from("woodland-defense-desktop.html"), "utf8");
	const scripts = Array.from(template.matchAll(scriptTags), match => match[1]);
	if (scripts[0] !== "js/td.js" || !scripts.includes("js/td-msg-zh.js")) throw new Error("Missing game scripts in the desktop template");

	const html = template.replace(scriptTags, (tag, source) =>
		source === scripts[0] ? '\t<script src="td-pkg-zh-min.js"></script>\n' : ""
	);

	await fs.mkdir(to(), { recursive: true });
	const desktop = pageTitle(html, "电脑版");
	const [chineseBundle] = await Promise.all([
		bundle(scripts, "zh"),
		bundle(scripts, "en"),
		fs.writeFile(to("woodland-defense-desktop.html"), desktop),
		fs.cp(from("assets"), to("assets"), { recursive: true }),
		fs.cp(from("css"), to("css"), { recursive: true }),
		fs.copyFile(from("favicon.ico"), to("favicon.ico"))
	]);
	await fs.writeFile(to("woodland-defense-mobile.html"), await standalone(html, chineseBundle));
	await fs.rm(to("td.html"), { force: true });
}

build().catch(error => {
	console.error(error);
	process.exitCode = 1;
});
