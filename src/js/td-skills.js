/* Player-cast battlefield skills. Timers use simulation ticks. */

_TD.a.push(function (TD) {
	var definitions = [
		{ id: "dragon", name: "火龙", detail: "逆向沿路冲锋、击退", cooldown: 32, color: "#f0a66f", start: startDragon },
		{ id: "rain", name: "火雨", detail: "全图三轮火球", cooldown: 28, color: "#ef8b67", start: startRain },
		{ id: "freeze", name: "冰封", detail: "全图冻结 2.5 秒", cooldown: 24, color: "#93d9eb", start: startFreeze },
		{ id: "storm", name: "天雷", detail: "优先拦截城堡前敌军", cooldown: 20, color: "#c6b7ef", start: startStorm }
	];
	TD.skillDefinitions = definitions;

	TD.Skills = function (scene) {
		var manager = new TD.Element("battle-skills", { render_level: 5 });
		manager.cooldowns = {};
		manager.effects = [];
		manager.killed = 0;
		manager.cast = function (id) {
			var skill = definitions.find(function (definition) { return definition.id === id; });
			if (!skill || scene.state !== 1 || scene.is_gameover || this.cooldowns[id] || !this.hasTargets()) return false;
			var effect = skill.start(this);
			if (!effect) return false;
			this.cooldowns[id] = skill.cooldown * TD.exp_fps;
			this.effects.push(effect);
			return true;
		};
		manager.hasTargets = function () {
			return !!scene.map.anyMonster(function (monster) { return monster.is_valid; });
		};
		manager.step = function () {
			var cooldowns = this.cooldowns;
			Object.keys(cooldowns).forEach(function (id) {
				if (--cooldowns[id] === 0) delete cooldowns[id];
			});
			this.effects = this.effects.filter(function (effect) { return effect.step(); });
		};
		manager.render = function () {
			var ctx = TD.ctx;
			this.effects.forEach(function (effect) {
				ctx.save();
				effect.render(ctx);
				ctx.restore();
			});
		};
		manager.addToScene(scene, 1, 5);
		return manager;
	};

	function enemies(map) {
		return map.monsters.filter(function (monster) { return monster.is_valid; });
	}

	function damage(base, growth) {
		return Math.round(base + growth * Math.max(0, TD.difficulty - 1));
	}

	function point(unit) {
		return { x: unit.cx, y: unit.cy };
	}

	function pathPoint(path, position) {
		var index = Math.floor(position);
		var start = path[index];
		var end = path[index + 1] || start;
		var fraction = position - index;
		return {
			x: start.cx + (end.cx - start.cx) * fraction,
			y: start.cy + (end.cy - start.cy) * fraction
		};
	}

	function distanceToSegment(monster, from, to) {
		var dx = to.x - from.x;
		var dy = to.y - from.y;
		var length = dx * dx + dy * dy;
		var projection = length ? ((monster.cx - from.x) * dx + (monster.cy - from.y) * dy) / length : 0;
		projection = Math.max(0, Math.min(1, projection));
		return Math.hypot(monster.cx - from.x - dx * projection, monster.cy - from.y - dy * projection);
	}

	function startDragon(source) {
		var map = source.scene.map;
		var path = map.getRouteField([]).path(map.entrance).reverse();
		if (path.length < 2) return null;

		var position = 0;
		var remaining = Math.round(TD.exp_fps * 0.35);
		var hit = new Set();
		var attack = damage(180, 11);
		var reach = TD.grid_size * 0.9;
		return {
			step: function () {
				if (position === path.length - 1) return --remaining > 0;
				var previous = position;
				position = Math.min(path.length - 1, position + 22 / TD.exp_fps);
				var from = pathPoint(path, previous);
				var to = pathPoint(path, position);
				// Split a tick at its turn so the swept hitbox follows the corridor.
				var corner = Math.floor(position) > Math.floor(previous) ? pathPoint(path, Math.floor(position)) : to;
				map.eachMonster(function (monster) {
					if (!monster.is_valid || hit.has(monster)) return;
					if (Math.min(distanceToSegment(monster, from, corner), distanceToSegment(monster, corner, to)) > reach) return;
					hit.add(monster);
					monster.beHit(source, attack, true, "fire");
					monster.pushBack(1.4, true);
				});
				return true;
			},
			render: function (ctx) {
				drawDragon(ctx, path, position, Math.min(1, remaining / 5));
			}
		};
	}

	function drawDragon(ctx, path, position, opacity) {
		var scale = _TD.retina;
		var head = pathPoint(path, position);
		var next = pathPoint(path, Math.min(path.length - 1, position + 0.2));
		var tail = pathPoint(path, Math.max(0, position - 0.45));
		var angle = position < path.length - 1 ? Math.atan2(next.y - head.y, next.x - head.x) :
			Math.atan2(head.y - tail.y, head.x - tail.x);
		ctx.globalAlpha *= opacity;
		ctx.lineCap = "round";
		ctx.lineJoin = "round";
		ctx.beginPath();
		ctx.moveTo(head.x, head.y);
		for (var offset = 0.22; offset < 3.1 && position >= offset; offset += 0.22) {
			var p = pathPoint(path, position - offset);
			ctx.lineTo(p.x, p.y);
		}
		ctx.lineWidth = 14 * scale;
		ctx.strokeStyle = "#a83c24a8";
		ctx.stroke();
		ctx.lineWidth = 7 * scale;
		ctx.strokeStyle = "#ef7846e8";
		ctx.stroke();
		ctx.lineWidth = 2.4 * scale;
		ctx.strokeStyle = "#ffc87c";
		ctx.stroke();

		ctx.translate(head.x, head.y);
		ctx.rotate(angle);
		ctx.scale(scale, scale);
		ctx.beginPath();
		ctx.moveTo(-5, -9);
		ctx.lineTo(-15, -14);
		ctx.lineTo(-10, -6);
		ctx.lineTo(-18, -4);
		ctx.lineTo(-11, 0);
		ctx.lineTo(-18, 4);
		ctx.lineTo(-10, 6);
		ctx.lineTo(-15, 14);
		ctx.lineTo(-5, 9);
		ctx.lineTo(5, 8);
		ctx.lineTo(9, 5);
		ctx.lineTo(16, 4);
		ctx.lineTo(16, -4);
		ctx.lineTo(9, -5);
		ctx.lineTo(5, -8);
		ctx.closePath();
		ctx.fillStyle = "#9f3827";
		ctx.strokeStyle = "#ffbe71";
		ctx.lineWidth = 1.6;
		ctx.fill();
		ctx.stroke();
		ctx.fillStyle = "#df673e";
		ctx.fillRect(-5, -1.3, 20, 2.6);
		ctx.fillStyle = "#fff0b4";
		ctx.fillRect(2, -5.2, 3.8, 2);
		ctx.fillRect(2, 3.2, 3.8, 2);
		ctx.fillStyle = "#602a24";
		ctx.fillRect(12, -2.9, 2.1, 1.2);
		ctx.fillRect(12, 1.7, 2.1, 1.2);
	}

	function startRain(source) {
		var map = source.scene.map;
		var span = Math.round(0.6 * TD.exp_fps);
		var fall = Math.round(0.38 * TD.exp_fps);
		var tick = 0;
		var phase = 0;
		var attack = damage(54, 3);
		var points = rainPoints(map, 0, enemies(map));
		return {
			step: function () {
				tick++;
				phase = tick % span;
				if (tick === span * 3) return false;
				if (phase === 0) {
					points = rainPoints(map, tick / span, enemies(map));
				} else if (phase === fall) {
					var live = enemies(map);
					points = rainPoints(map, Math.floor(tick / span), live);
					live.forEach(function (monster) { monster.beHit(source, attack, true, "fire"); });
				}
				return true;
			},
			render: function (ctx) {
				var scale = _TD.retina;
				if (phase < fall) {
					var drop = 1 - phase / fall;
					ctx.lineCap = "round";
					points.forEach(function (p) {
						var x = p.x - (46 * drop + 3) * scale;
						var y = p.y - (97 * drop + 3) * scale;
						ctx.beginPath();
						ctx.moveTo(x - 9 * scale, y - 21 * scale);
						ctx.lineTo(x, y);
						ctx.strokeStyle = "#dc6039ad";
						ctx.lineWidth = 6 * scale;
						ctx.stroke();
						ctx.strokeStyle = "#ffe5a1";
						ctx.lineWidth = 2.4 * scale;
						ctx.stroke();
					});
				} else {
					var progress = (phase - fall) / (span - fall);
					ctx.globalAlpha = 0.8 * (1 - progress);
					ctx.strokeStyle = "#ffd59b";
					ctx.lineWidth = 1.6 * scale;
					points.forEach(function (p) { circle(ctx, p.x, p.y, (4 + 11 * progress) * scale); });
				}
			}
		};
	}

	function rainPoints(map, round, targets) {
		var points = [];
		for (var row = 0; row < 4; row++) {
			for (var col = 0; col < 4; col++) {
				var x = (col + 0.26 + (row + round) % 3 * 0.17) * map.width / 4;
				var y = (row + 0.28 + (col + round * 2) % 3 * 0.16) * map.height / 4;
				points.push({ x: map.x + x, y: map.y + y });
			}
		}
		return points.concat(targets.slice(0, 20).map(point));
	}

	function circle(ctx, x, y, radius) {
		ctx.beginPath();
		ctx.arc(x, y, radius, 0, Math.PI * 2);
		ctx.stroke();
	}

	function fadingEffect(seconds, draw, onTick) {
		var total = Math.round(seconds * TD.exp_fps);
		var remaining = total;
		return {
			step: function () {
				if (--remaining === 0) return false;
				if (onTick) onTick(remaining);
				return true;
			},
			render: function (ctx) { draw(ctx, remaining / total); }
		};
	}

	function startFreeze(source) {
		var map = source.scene.map;
		var frozen = new Set();
		function freezeArrivals(ticks) {
			map.eachMonster(function (monster) {
				if (!monster.is_valid || frozen.has(monster)) return;
				frozen.add(monster);
				monster.applyMovementEffect("deepFreeze", ticks / TD.exp_fps, 0, true);
			});
		}
		freezeArrivals(Math.round(2.5 * TD.exp_fps));
		return fadingEffect(2.5, function (ctx, fade) {
			ctx.fillStyle = "#b5e7fc";
			ctx.globalAlpha = 0.11 * fade;
			ctx.fillRect(map.x, map.y, map.width, map.height);
			ctx.strokeStyle = "#d9f8ff";
			ctx.lineWidth = _TD.retina;
			ctx.globalAlpha = 0.7 * fade;
			ctx.strokeRect(map.x + _TD.retina, map.y + _TD.retina, map.width - 2 * _TD.retina, map.height - 2 * _TD.retina);
			map.eachMonster(function (monster) {
				if (monster.is_valid && monster.effects.deepFreeze) {
					circle(ctx, monster.cx, monster.cy, monster.r + 4 * _TD.retina);
				}
			});
		}, freezeArrivals);
	}

	function distanceToExit(monster, field) {
		var grid = monster.next_grid || monster.grid;
		var cells = field.distance(grid);
		if (cells < 0) return Infinity;
		return cells + Math.hypot(monster.cx - grid.cx, monster.cy - grid.cy) / TD.grid_size;
	}

	function startStorm(source) {
		var map = source.scene.map;
		var field = map.getRouteField([]);
		var targets = enemies(map).sort(function (first, second) {
			return distanceToExit(first, field) - distanceToExit(second, field);
		}).slice(0, 6);
		var attack = damage(145, 8);
		var points = targets.map(point);
		targets.forEach(function (monster) {
			monster.beHit(source, Math.round(attack * (monster.effects.wet ? 1.25 : 1)));
		});
		return fadingEffect(0.55, function (ctx, fade) {
			var scale = _TD.retina;
			ctx.lineJoin = "round";
			ctx.globalAlpha = fade;
			points.forEach(function (p) {
				ctx.beginPath();
				ctx.moveTo(p.x + 13 * scale, p.y - 55 * scale);
				ctx.lineTo(p.x - 4 * scale, p.y - 33 * scale);
				ctx.lineTo(p.x + 5 * scale, p.y - 22 * scale);
				ctx.lineTo(p.x, p.y);
				ctx.strokeStyle = "#a192df";
				ctx.lineWidth = 5 * scale;
				ctx.stroke();
				ctx.strokeStyle = "#fcf3ff";
				ctx.lineWidth = 1.6 * scale;
				ctx.stroke();
				circle(ctx, p.x, p.y, (6 + 15 * (1 - fade)) * scale);
			});
		});
	}
});
