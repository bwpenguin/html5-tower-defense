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

	function tower(ctx, style, angle, type) {
		ellipse(ctx, 2, 6, 14, 9, "#11160eb8");

		var foundation = [[-11,-7],[-6,-11],[7,-11],[12,-6],[12,6],[7,11],[-7,11],[-12,6]];
		silhouette(ctx, foundation, "#3b4037", "#1e251c");
		ctx.save();
		ctx.translate(-1, -2);
		silhouette(ctx, foundation, style.stone, "#33382d");
		ellipse(ctx, 0, 0, 8, 8, "#3d4439");
		[[0,-9], [10,0], [0,9], [-10,0]].forEach(function (bolt) {
			ellipse(ctx, bolt[0], bolt[1], 1.3, 1.15, "#ccc4a1");
		});
		ctx.restore();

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

	TD.paintBuilding = function (ctx, type, x, y, scale, angle, alpha) {
		ctx.save();
		ctx.translate(x, y);
		ctx.scale(scale, scale);
		ctx.lineWidth = 1;
		ctx.lineJoin = "round";
		if (alpha !== undefined) ctx.globalAlpha *= alpha;
		if (type === "wall") wall(ctx);
		else tower(ctx, towerStyles[type], angle, type);
		ctx.restore();
	};

	TD.renderBuilding = function (building) {
		var angle = 0;
		if (building.is_weapon) {
			var target = building.getTargetPosition();
			angle = Math.atan2(target[1] - building.cy, target[0] - building.cx);
			var reach = TD.grid_size / 2;
			building.muzzle = building.type === "laser_gun" ? [building.cx, building.cy] :
				[building.cx + Math.cos(angle) * reach, building.cy + Math.sin(angle) * reach];
		}
		TD.paintBuilding(TD.ctx, building.type, building.cx, building.cy, _TD.retina, angle, building.is_pre_building ? 0.66 : 1);
	};

	TD.paintLandmark = function (grid) {
		var ctx = TD.ctx;
		ctx.save();
		ctx.translate(grid.cx, grid.cy);
		ctx.scale(_TD.retina, _TD.retina);
		ctx.lineJoin = "round";
		ctx.lineWidth = 0.9;
		ellipse(ctx, 1.5, 6, 14, 8, "#13170ebe");
		if (grid.is_entrance) {
			ellipse(ctx, 0, 0, 13.5, 12.5, "#252f28");
			ellipse(ctx, 0, -1, 11, 10, "#60706a");
			ellipse(ctx, 0, -1, 8, 7, "#23483f");
			var portal = ctx.createRadialGradient(-2, -2, 1, 0, -1, 8);
			portal.addColorStop(0, "#a0e9cc");
			portal.addColorStop(1, "#306253");
			ellipse(ctx, 0, -1, 7, 6, portal);
			for (var i = 0; i < 8; i++) {
				var angle = i * Math.PI / 4;
				ellipse(ctx, Math.cos(angle) * 10.5, -1 + Math.sin(angle) * 9.7, 3, 2.2, i % 2 ? "#89958a" : "#a7aa91");
			}
		} else if (grid.is_exit) {
			silhouette(ctx, [[-13,8],[-13,-8],[-9,-8],[-9,-11],[-5,-11],[-5,-8],[5,-8],[5,-11],[9,-11],[9,-8],[13,-8],[13,8]], "#a69269", "#433d2e");
			ctx.fillStyle = "#61563f";
			ctx.fillRect(-13, 5, 26, 5);
			ctx.fillStyle = "#e2c79a";
			ctx.fillRect(-11, -6, 22, 2);
			ctx.fillRect(-9, -10, 4, 3);
			ctx.fillRect(5, -10, 4, 3);
			ellipse(ctx, 0, 2, 4.1, 4, "#624424");
			ctx.fillStyle = "#67492c";
			ctx.fillRect(-4, 3, 8, 7);
			ctx.fillStyle = "#d39b55";
			ctx.fillRect(-1, 2, 2, 6);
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
