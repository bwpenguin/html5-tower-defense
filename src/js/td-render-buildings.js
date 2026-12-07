/*
 * Copyright (c) 2011.
 * Author: oldj <oldj.wu@gmail.com>
 */

_TD.a.push(function (TD) {
	var towerStyles = {
		LMG: { trim: "#79acab", stone: "#6e8077", barrels: [-2.0, 2.0], bore: 2.5 },
		cannon: { trim: "#d6a460", stone: "#92876a", barrels: [0], bore: 5 },
		HMG: { trim: "#c47b5a", stone: "#7d7264", barrels: [-3, 3], bore: 4 },
		laser_gun: { trim: "#94d6c7", stone: "#6b8d80" }
	};

	function ellipse(ctx, x, y, rx, ry, color) {
		ctx.fillStyle = color;
		ctx.beginPath();
		ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
		ctx.fill();
	}

	function silhouette(ctx, points, fill, outline) {
		ctx.beginPath();
		ctx.moveTo(points[0][0], points[0][1]);
		points.slice(1).forEach(function (point) { ctx.lineTo(point[0], point[1]); });
		ctx.closePath();
		ctx.fillStyle = fill;
		ctx.fill();
		if (outline) {
			ctx.strokeStyle = outline;
			ctx.stroke();
		}
	}

	function wall(ctx) {
		ellipse(ctx, 1.5, 6, 14, 8, "#11160ec2");
		silhouette(ctx, [[-12,-8],[8,-8],[12,-4],[12,9],[-10,9],[-12,5]], "#484638", "#24271e");
		silhouette(ctx, [[-12,-9],[7,-9],[12,-5],[10,1],[-10,1],[-13,-4]], "#a09a7d", "#544e3d");
		for (var row = 0; row < 2; row++) {
			for (var i = 0; i < 3; i++) {
				var x = -11 + i * 7 + row;
				var y = -7 + row * 7;
				ctx.fillStyle = ["#c0b69a", "#928a72", "#aeab8b"][(i + row) % 3];
				ctx.fillRect(x, y, 6, 5);
				ctx.fillStyle = "#d7c9a1";
				ctx.fillRect(x, y, 5, 1);
				ctx.fillStyle = "#696351";
				ctx.fillRect(x, y + 4, 6, 1);
			}
		}
		ctx.fillStyle = "#5a6350";
		ctx.fillRect(-7, 6, 5, 1);
		ctx.fillRect(6, 5, 4, 1);
	}

	function foundation(ctx, stone) {
		ellipse(ctx, 2, 6, 14, 9, "#11160eb8");

		var basePoints = [[-11,-7],[-6,-11],[7,-11],[12,-6],[12,6],[7,11],[-7,11],[-12,6]];
		silhouette(ctx, basePoints, "#3b4037", "#1e251c");
		ctx.save();
		ctx.translate(-1, -2);
		silhouette(ctx, basePoints, stone, "#33382d");
		ellipse(ctx, 0, 0, 8, 8, "#3d4439");
		[[0,-9], [10,0], [0,9], [-10,0]].forEach(function (bolt) {
			ellipse(ctx, bolt[0], bolt[1], 1.3, 1.15, "#ccc4a1");
		});
		ctx.restore();
	}

	function tower(ctx, style, angle, type) {
		foundation(ctx, style.stone);
		ctx.rotate(angle);
		if (type === "laser_gun") {
			silhouette(ctx, [[-9,-7],[7,-6],[11,-4],[11,4],[7,6],[-9,7]], "#454c45", "#242b25");
			silhouette(ctx, [[-7,-5],[3,-5],[11,-2],[11,2],[3,5],[-7,5]], style.trim, "#325e57");
			ctx.fillStyle = "#d4fae9";
			ctx.fillRect(-4, -1.4, 14, 2);
		} else {
			style.barrels.forEach(function (offset) {
				var depth = style.bore;
				ctx.fillStyle = "#222a24";
				ctx.fillRect(1, offset - depth / 2 - 1, 15, depth + 2);
				ctx.fillStyle = "#67716a";
				ctx.fillRect(2, offset - depth / 2, 13, depth);
				ctx.fillStyle = "#aeb29b";
				ctx.fillRect(4, offset - depth / 2, 10, 1);
				ctx.fillStyle = "#303932";
				ctx.fillRect(13, offset - depth / 2 - 1, 3, depth + 2);
			});
			var head = type === "HMG" ? 8 : type === "LMG" ? 6 : 7;
			silhouette(ctx, [[-head,-5],[-head+2,-head],[3,-head],[7,-4],[7,4],[3,head],[-head+2,head],[-head,5]], style.trim, "#343b30");
			ctx.fillStyle = "#4e5140";
			ctx.fillRect(-head + 2, -2, 6, 4);
			ctx.fillStyle = "#f0e7bd";
			ctx.fillRect(-head + 2, -3.5, 6, 1.2);
		}
	}

	function elementalGlyph(ctx, type, color) {
		ctx.strokeStyle = ctx.fillStyle = color;
		ctx.lineWidth = 1.45;
		ctx.lineCap = "round";

		switch (type) {
			case "thunder":
				silhouette(ctx, [[1,-8],[-5,0],[-.5,0],[-2,7],[6,-2],[1,-2]], color);
				break;
			case "fire":
				ctx.beginPath();
				ctx.moveTo(0, -8);
				ctx.quadraticCurveTo(1, -4, 4, -1);
				ctx.bezierCurveTo(10, 9, -9, 9, -5, 0);
				ctx.quadraticCurveTo(-4, 1, -2, -1);
				ctx.quadraticCurveTo(0, -4, 0, -8);
				ctx.fill();
				ellipse(ctx, 0, 3.2, 1.4, 2.1, "#fff3bf");
				break;
			case "frost":
				for (var i = 0; i < 3; i++) {
					ctx.save();
					ctx.rotate(i * Math.PI / 3);
					ctx.beginPath();
					ctx.moveTo(0, -7);
					ctx.lineTo(0, 7);
					ctx.moveTo(-2.5, -5.4);
					ctx.lineTo(0, -3);
					ctx.lineTo(2.5, -5.4);
					ctx.stroke();
					ctx.restore();
				}
				break;
			case "poison":
				ctx.beginPath();
				ctx.moveTo(-3, -7);
				ctx.lineTo(3, -7);
				ctx.moveTo(-2, -7);
				ctx.lineTo(-2, -3);
				ctx.quadraticCurveTo(-9, 5, -4, 6);
				ctx.lineTo(4, 6);
				ctx.quadraticCurveTo(9, 5, 2, -3);
				ctx.lineTo(2, -7);
				ctx.stroke();
				ellipse(ctx, 0, 3, 2.7, 1.65, color);
				break;
			case "wind":
				ctx.beginPath();
				ctx.moveTo(-7, -4);
				ctx.lineTo(3, -4);
				ctx.quadraticCurveTo(7, -4, 5.5, -7);
				ctx.moveTo(-7, 0);
				ctx.lineTo(6, 0);
				ctx.moveTo(-5, 4);
				ctx.lineTo(3, 4);
				ctx.quadraticCurveTo(5, 4, 4.8, 6);
				ctx.stroke();
				break;
			case "water":
				ctx.beginPath();
				ctx.moveTo(0, -8);
				ctx.bezierCurveTo(2, -5, 7, -1, 6, 3);
				ctx.bezierCurveTo(5, 8, -5, 8, -6, 3);
				ctx.bezierCurveTo(-7, -1, -2, -5, 0, -8);
				ctx.fill();
				ellipse(ctx, -2.4, 1.7, 1.1, 2, "#def8ff");
				break;
			case "wood":
				ctx.beginPath();
				ctx.moveTo(0, 7);
				ctx.quadraticCurveTo(1, 0, 5, -6);
				ctx.moveTo(0, 4);
				ctx.quadraticCurveTo(-3, 2, -6, -2);
				ctx.stroke();
				silhouette(ctx, [[1,1],[1,-4],[4,-7],[8,-8],[7,-3],[5,0]], color);
				silhouette(ctx, [[-1,4],[-5,4],[-8,1],[-9,-3],[-5,-2],[-2,0]], color);
				break;
			case "earth":
				silhouette(ctx, [[-8,6],[-4,-1],[-1,1],[2,-7],[6,-3],[8,6]], color);
				silhouette(ctx, [[2,-7],[6,-3],[8,6],[3,4]], "#a37050");
				break;
		}
	}

	TD.paintBuilding = function (ctx, type, x, y, scale, angle, alpha) {
		ctx.save();
		ctx.translate(x, y);
		ctx.scale(scale, scale);
		ctx.lineWidth = 1;
		ctx.lineJoin = "round";
		if (alpha !== undefined) ctx.globalAlpha *= alpha;
		var style = towerStyles[type];
		if (type === "wall") {
			wall(ctx);
		} else if (style) {
			tower(ctx, style, angle, type);
		} else {
			var element = TD.getDefaultBuildingAttributes(type).element;
			foundation(ctx, "#806f59");
			ellipse(ctx, 0, -1, 9.5, 8.5, "#29332b");
			ellipse(ctx, 0, -1, 8.5, 7.5, "#394339");
			ctx.translate(0, -1);
			elementalGlyph(ctx, type, element.color);
		}
		ctx.restore();
	};

	TD.renderBuilding = function (building) {
		var angle = 0;
		if (building.is_weapon) {
			var target = building.getTargetPosition();
			angle = Math.atan2(target[1] - building.cy, target[0] - building.cx);

		}
		var overlay = building.map.routeOverlay;
		var removing = overlay && overlay.removals && overlay.removals.indexOf(building.grid) !== -1;
		var alpha = removing ? 0.24 : building.is_pre_building ? 0.66 : 1;
		TD.paintBuilding(TD.ctx, building.type, building.cx, building.cy, _TD.retina, angle, alpha);
	};

	function paintCave(ctx) {
		silhouette(ctx, [[-14,9],[-12,1],[-10,-6],[-5,-11],[1,-13],[7,-11],[11,-6],[13,1],[15,8],[11,12],[-9,12]], "#555b4e", "#242e25");
		silhouette(ctx, [[-12,5],[-11,-2],[-8,-7],[-3,-11],[2,-11],[6,-8],[3,-5],[-4,-5],[-8,3]], "#9d9a80");
		silhouette(ctx, [[2,-11],[8,-10],[12,-6],[13,2],[15,8],[9,9],[6,1],[4,-5]], "#717462");
		silhouette(ctx, [[-14,9],[-10,3],[-7,5],[-8,10],[-10,12]], "#7c8764");
		silhouette(ctx, [[7,7],[10,5],[14,7],[13,11],[9,12]], "#7c8764");

		var shade = ctx.createLinearGradient(0, -8, 0, 11);
		shade.addColorStop(0, "#111914");
		shade.addColorStop(0.65, "#1d3228");
		shade.addColorStop(1, "#315449");
		silhouette(ctx, [[-9,10],[-8,3],[-5,-3],[-2,-7],[3,-7],[6,-4],[8,1],[10,10],[5,11],[-4,11]], shade, "#30382d");
		ellipse(ctx, 0.5, 8.8, 5.8, 1.4, "#48725b");
		ellipse(ctx, -2.3, 2.3, 0.95, 0.7, "#acdcb1");
		ellipse(ctx, 2.6, 2.3, 0.95, 0.7, "#acdcb1");
	}

	function paintCastle(ctx) {
		silhouette(ctx, [[-13,10],[-13,-3],[13,-3],[13,10],[10,12],[-10,12]], "#685a43", "#3f3528");
		silhouette(ctx, [[-7,8],[-7,-9],[-4,-9],[-4,-6],[-2,-6],[-2,-9],[2,-9],[2,-6],[4,-6],[4,-9],[7,-9],[7,8]], "#c9b58a", "#5e513d");
		silhouette(ctx, [[-13,10],[-13,-5],[-10,-5],[-10,-3],[-8,-3],[-8,-5],[-6,-5],[-6,10]], "#a48d65", "#5e513d");
		silhouette(ctx, [[6,10],[6,-5],[8,-5],[8,-3],[10,-3],[10,-5],[13,-5],[13,10]], "#a48d65", "#5e513d");
		ctx.fillStyle = "#e0cda3";
		ctx.fillRect(-5, -5, 10, 1);
		ctx.fillRect(-12, -2, 5, 1);
		ctx.fillRect(7, -2, 5, 1);
		ctx.fillStyle = "#64563f";
		ctx.fillRect(-10, 0, 1.4, 3.6);
		ctx.fillRect(9, 0, 1.4, 3.6);
		ellipse(ctx, 0, 5, 3.8, 4.2, "#46382a");
		ctx.fillStyle = "#46382a";
		ctx.fillRect(-3.8, 5, 7.6, 5);
		ctx.fillStyle = "#b99161";
		ctx.fillRect(-4, 10, 8, 1.4);
		ctx.fillRect(-1, 5, 1.4, 3.4);
		ctx.fillRect(-0.6, -14.4, 1.1, 6.1);
		silhouette(ctx, [[0,-14.5],[6,-13.7],[4,-12],[6,-10.8],[0,-11.3]], "#b36c50");
	}

	TD.paintLandmark = function (grid) {
		var ctx = TD.ctx;
		ctx.save();
		ctx.translate(grid.cx, grid.cy);
		ctx.scale(_TD.retina, _TD.retina);
		ctx.lineJoin = "round";
		ctx.lineWidth = 0.9;
		ellipse(ctx, 1.5, 6, 14, 8, "#13170ebe");
		if (grid.is_entrance) {
			paintCave(ctx);
		} else if (grid.is_exit) {
			paintCastle(ctx);
		} else if (!grid.passable_flag) {
			silhouette(ctx, [[-14,5],[-9,-7],[-3,-11],[6,-10],[12,-3],[13,7],[7,11],[-7,10]], "#5b6050", "#363c30");
			silhouette(ctx, [[-12,3],[-8,-6],[-2,-10],[6,-8],[9,-1],[2,4]], "#a39c83");
			silhouette(ctx, [[3,5],[10,-3],[12,6],[8,9],[-1,8]], "#777b63");
			silhouette(ctx, [[-8,-4],[-5,-7],[0,-7],[-3,-4]], "#bab19a");
		} else {
			ctx.fillStyle = "#2c372b";
			ctx.fillRect(-12, -8, 24, 16);
			ctx.strokeStyle = "#bb9f63";
			ctx.strokeRect(-11, -7, 22, 14);
			for (var j = -7; j <= 7; j += 7) {
				ctx.beginPath();
				ctx.moveTo(j - 2, 4);
				ctx.lineTo(j + 2, -4);
				ctx.stroke();
			}
		}
		ctx.restore();
	};
});
