/*
 * Elemental attacks and their playfield effects.
 */

_TD.a.push(function (TD) {
	function point(unit) {
		return [unit.cx, unit.cy];
	}

	function distanceSquared(unit, x, y) {
		var dx = unit.cx - x;
		var dy = unit.cy - y;
		return dx * dx + dy * dy;
	}

	function thunder(tower, first) {
		var hit = [];
		var path = [point(tower)];
		var current = first;
		var limit = Math.pow(tower.element.radius * TD.grid_size, 2);
		var damage = tower.damage;
		while (current && hit.length < 3) {
			hit.push(current);
			path.push(point(current));
			var shock = current.effects.wet ? damage * 1.25 : damage;
			current.beHit(tower, Math.round(shock));
			if (hit.length === 3) break;
			var closest = null;
			var shortest = limit;
			tower.map.eachMonster(function (monster) {
				if (!monster.is_valid || hit.indexOf(monster) !== -1) return;
				var distance = distanceSquared(monster, current.cx, current.cy);
				if (distance <= shortest) {
					shortest = distance;
					closest = monster;
				}
			});
			current = closest;
			damage *= 0.7;
		}
		return unevenArc(path);
	}

	function unevenArc(path) {
		var arc = [path[0]];
		for (var i = 1; i < path.length; i++) {
			var a = path[i - 1];
			var b = path[i];
			var dx = b[0] - a[0];
			var dy = b[1] - a[1];
			var distance = Math.hypot(dx, dy);
			if (distance > 0) {
				var skew = Math.min(distance * 0.18, TD.grid_size * 0.17) / distance;
				arc.push([a[0] + dx / 3 - dy * skew, a[1] + dy / 3 + dx * skew]);
				arc.push([b[0] - dx / 3 + dy * skew, b[1] - dy / 3 - dx * skew]);
			}
			arc.push(b);
		}
		return arc;
	}

	function areaAttack(tower, target, center, radius) {
		var radiusSquared = radius * radius;
		var primaryDamage = tower.type === "poison" ? Math.ceil(tower.damage * 0.35) : tower.damage;
		var splashDamage = Math.round(primaryDamage * 0.65);
		var ignoresArmor = tower.type === "fire" || tower.type === "poison";
		tower.map.eachMonster(function (monster) {
			if (!monster.is_valid || distanceSquared(monster, center[0], center[1]) > radiusSquared) return;
			if (tower.type === "earth") monster.applyArmorBreak(2.5, 30);
			monster.beHit(tower, monster === target ? primaryDamage : splashDamage, ignoresArmor, tower.type);

			switch (tower.type) {
				case "fire":
					monster.applyDamageEffect("burn", tower, Math.ceil(tower.damage * 0.16), 3, true);
					break;
				case "frost":
					monster.applyMovementEffect("freeze", 0.75, 0);
					monster.applyMovementEffect("chill", 2.5, 0.45);
					break;
				case "poison":
					monster.applyDamageEffect("poison", tower, Math.ceil(tower.damage * 0.28), 4, true);
					break;
				case "water":
					monster.applyMovementEffect("wet", 2.25, 0.65);
					break;
				case "earth":
					monster.applyMovementEffect("stagger", 0.4, 0);
					break;
				case "wood":
					monster.applyMovementEffect("root", 0.6, 0);
					monster.applyFireVulnerability(2.5);
					break;
			}
		});
	}

	TD.fireElementalTower = function (tower) {
		var target = tower.target;
		var center = point(target);
		var origin = point(tower);
		var radius = (tower.element.radius || 0.55) * TD.grid_size;
		var arc;
		switch (tower.type) {
			case "thunder":
				arc = thunder(tower, target);
				break;
			case "fire":
			case "frost":
			case "poison":
			case "water":
			case "earth":
			case "wood":
				areaAttack(tower, target, center, radius);
				break;
			case "wind":
				target.beHit(tower, tower.damage);
				target.pushBack(0.8);
				break;
		}
		showAttack(tower, origin, center, radius, arc);
	};

	function showAttack(tower, origin, center, radius, arc) {
		var effect = new TD.Element(null, { render_level: 5 });
		var totalTicks = tower.type === "thunder" ? 7 : 11;
		var remaining = totalTicks;
		effect.step = function () {
			if (--remaining <= 0) this.del();
		};
		effect.render = function () {
			var ctx = TD.ctx;
			var progress = 1 - remaining / totalTicks;
			var scale = _TD.retina;
			var color = tower.element.color;
			ctx.save();
			ctx.lineJoin = "round";
			ctx.lineCap = "round";
			ctx.globalAlpha = 0.87 - 0.60 * progress;
			ctx.strokeStyle = ctx.fillStyle = color;
			if (arc) {
				ctx.beginPath();
				ctx.moveTo(arc[0][0], arc[0][1]);
				arc.slice(1).forEach(function (p) { ctx.lineTo(p[0], p[1]); });
				ctx.lineWidth = 3.4 * scale;
				ctx.stroke();
				ctx.strokeStyle = "#fff";
				ctx.lineWidth = scale;
				ctx.stroke();
			} else if (tower.type === "wind") {
				drawGust(ctx, origin, center, progress, scale);
			} else {
				drawImpact(ctx, tower.type, center, radius, progress, scale);
			}
			ctx.restore();
		};
		effect.addToScene(tower.scene, 1, 5);
	}

	function drawGust(ctx, origin, center, progress, scale) {
		var angle = Math.atan2(center[1] - origin[1], center[0] - origin[0]);
		ctx.translate(center[0], center[1]);
		ctx.rotate(angle);
		ctx.lineWidth = 1.6 * scale;
		for (var i = -1; i <= 1; i++) {
			var x = (-11 + progress * 18 - Math.abs(i) * 4) * scale;
			var y = i * 6 * scale;
			ctx.beginPath();
			ctx.moveTo(x - 12 * scale, y);
			ctx.quadraticCurveTo(x, y - 4 * scale, x + 7 * scale, y);
			ctx.stroke();
		}
	}

	function drawImpact(ctx, type, center, radius, progress, scale) {
		ctx.translate(center[0], center[1]);
		var size = radius * (0.42 + 0.58 * progress);
		ctx.lineWidth = 1.6 * scale;
		ctx.beginPath();
		ctx.arc(0, 0, size, 0, 2 * Math.PI);
		ctx.stroke();
		ctx.save();
		ctx.globalAlpha *= type === "earth" ? 0.12 : 0.19;
		ctx.fill();
		ctx.restore();

		if (type === "water") {
			ctx.beginPath();
			ctx.arc(0, 0, size * 0.68, 0, 2 * Math.PI);
			ctx.stroke();
			return;
		}
		for (var i = 0; i < 6; i++) {
			ctx.save();
			ctx.rotate(i * Math.PI / 3 + Math.PI / 12);
			ctx.fillRect(size * 0.72, -scale, (type === "frost" ? 6 : 3) * scale, 2 * scale);
			ctx.restore();
		}
	}
});
