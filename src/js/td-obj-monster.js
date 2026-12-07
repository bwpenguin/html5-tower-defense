/*
 * Copyright (c) 2011.
 *
 * Author: oldj <oldj.wu@gmail.com>
 * Blog: http://oldj.net/
 *
 * Last Update: 2011/1/10 5:22:52
 */


// _TD.a.push begin
_TD.a.push(function (TD) {

	// monster 对象的属性、方法。注意属性中不要有数组、对象等
	// 引用属性，否则多个实例的相关属性会发生冲突
	var monster_obj = {
		_init: function (cfg) {
			cfg = cfg || {};
			this.is_monster = true;
			this.idx = cfg.idx || 1;
			this.difficulty = cfg.difficulty || 1.0;
			var attr = TD.getDefaultMonsterAttributes(this.idx);

			this.speed = Math.floor(
				(attr.speed + this.difficulty / 2) * (Math.random() * 0.5 + 0.75)
			);
			if (this.speed < 1) this.speed = 1;
			if (this.speed > cfg.max_speed) this.speed = cfg.max_speed;

			this.life = this.life0 = Math.floor(
				attr.life * (this.difficulty + 1) * (Math.random() + 0.5) * 0.5
			);
			if (this.life < 1) this.life = this.life0 = 1;

			this.shield = Math.floor(attr.shield + this.difficulty / 2);
			if (this.shield < 0) this.shield = 0;

			this.damage = Math.floor(
				(attr.damage || 1) * (Math.random() * 0.5 + 0.75)
			);
			if (this.damage < 1) this.damage = 1;

			this.money = attr.money || Math.floor(
					Math.sqrt((this.speed + this.life) * (this.shield + 1) * this.damage)
				);
			if (this.money < 1) this.money = 1;

			this.color = attr.color || TD.lang.rndRGB();
			this.r = Math.floor(this.damage * 1.2) * _TD.retina;
			if (this.r < (4 * _TD.retina)) this.r = 4 * _TD.retina;
			if (this.r > TD.grid_size / 2 - (4 * _TD.retina)) this.r = TD.grid_size / 2 - (4 * _TD.retina);
			this.render = attr.render;

			this.grid = null; // 当前格子
			this.map = null;
			this.next_grid = null;
			this.previous_grid = null;
			this.way = [];
			this.effects = {};
			this.stunRecovery = 0;
			this.pushRecovery = 0;
			this.toward = 2; // 默认面朝下方
			this._dx = 0;
			this._dy = 0;

			this.is_blocked = false; // 前进的道路是否被阻塞了
		},
		caculatePos: function () {
//		if (!this.map) return;
			var r = this.r;
			this.x = this.cx - r;
			this.y = this.cy - r;
			this.x2 = this.cx + r;
			this.y2 = this.cy + r;
		},

		/**
		 * 怪物被击中
		 * @param building {Element} 对应的建筑（武器）
		 * @param damage {Number} 本次攻击的原始伤害值
		 */
		beHit: function (building, damage, ignoresShield, damageType) {
			if (!this.is_valid) return;
			if (damageType === "fire" && this.effects.kindling) damage = Math.round(damage * 1.25);
			if (!ignoresShield) damage = Math.max(damage - this.getArmor(), Math.ceil(damage * 0.1));

			this.life -= damage;
			TD.score += Math.floor(Math.sqrt(damage));
			if (this.life <= 0) {
				this.beKilled(building);
			}


		},

		/**
		 * 怪物被杀死
		 * @param building {Element} 对应的建筑（武器）
		 */
		beKilled: function (building) {
			if (!this.is_valid) return;
			this.life = 0;
			this.is_valid = false;

			TD.money += this.money;
			building.killed++;

			TD.Explode(this.id + "-explode", {
				cx: this.cx,
				cy: this.cy,
				color: this.color,
				r: this.r,
				step_level: this.step_level,
				render_level: this.render_level,
				scene: this.grid.scene
			});
		},
		getArmor: function () {
			var fracture = this.effects.fracture;
			return fracture ? Math.floor(this.shield * (100 - fracture.reduction) / 100) : this.shield;
		},

		getInfo: function () {
			var armor = this.effects.fracture ? this.getArmor() + "/" + this.shield : this.shield;
			return TD._t("monster_info", [this.life, armor, this.speed, this.damage]);
		},

		applyArmorBreak: function (seconds, reduction) {
			if (!this.is_valid) return;
			var ticks = Math.round(seconds * TD.exp_fps);
			var current = this.effects.fracture;
			this.effects.fracture = {
				ticks: Math.max(ticks, current ? current.ticks : 0),
				reduction: Math.max(reduction, current ? current.reduction : 0)
			};
		},

		applyFireVulnerability: function (seconds) {
			if (!this.is_valid) return;
			var current = this.effects.kindling;
			var ticks = Math.round(seconds * TD.exp_fps);
			this.effects.kindling = { ticks: Math.max(ticks, current ? current.ticks : 0) };
		},

		applyMovementEffect: function (name, seconds, factor, overridesRecovery) {
			if (!this.is_valid || (factor === 0 && this.stunRecovery && !overridesRecovery)) return;
			var ticks = Math.round(seconds * TD.exp_fps);
			var current = this.effects[name];
			this.effects[name] = { ticks: Math.max(ticks, current ? current.ticks : 0), factor: factor };
			if (factor === 0) this.stunRecovery = Math.max(this.stunRecovery, ticks + Math.round(TD.exp_fps * 0.65));
		},

		applyDamageEffect: function (name, source, damage, seconds, ignoresShield) {
			if (!this.is_valid) return;
			var ticks = Math.round(seconds * TD.exp_fps);
			var current = this.effects[name];
			if (current) {
				current.ticks = Math.max(ticks, current.ticks);
				if (damage >= current.damage) {
					current.damage = damage;
					current.source = source;
				}
			} else {
				this.effects[name] = {
					ticks: ticks, untilHit: TD.exp_fps_half, source: source,
					damage: damage, ignoresShield: ignoresShield
				};
			}
		},

		stepEffects: function () {
			var factor = 1;
			if (this.stunRecovery) this.stunRecovery--;
			if (this.pushRecovery) this.pushRecovery--;
			var names = Object.keys(this.effects);
			for (var i = 0; i < names.length; i++) {
				var name = names[i];
				var effect = this.effects[name];
				if (effect.source) {
					if (--effect.untilHit === 0) {
						this.beHit(effect.source, effect.damage, effect.ignoresShield, name === "burn" ? "fire" : undefined);
						effect.untilHit = TD.exp_fps_half;
						if (!this.is_valid) return 0;
					}
				} else if (typeof effect.factor === "number") {
					factor = Math.min(factor, effect.factor);
				}
				if (--effect.ticks === 0) delete this.effects[name];
			}
			return factor;
		},

		pushBack: function (cells, overridesRecovery) {
			if (!this.is_valid || !this.grid || (this.pushRecovery && !overridesRecovery)) return;

			// Retreat along the current leg, then along the previous passable leg if needed.
			var distance = cells * TD.grid_size;
			var grid = this.grid;
			var progress = Math.hypot(grid.cx - this.cx, grid.cy - this.cy);
			if (progress > distance) {
				this.cx += (grid.cx - this.cx) * distance / progress;
				this.cy += (grid.cy - this.cy) * distance / progress;
			} else {
				this.cx = grid.cx;
				this.cy = grid.cy;
				var previous = this.previous_grid;
				if (progress < distance && previous && this.map.checkPassable(previous.mx, previous.my)) {
					var fraction = Math.min(1, (distance - progress) / TD.grid_size);
					this.cx += (previous.cx - grid.cx) * fraction;
					this.cy += (previous.cy - grid.cy) * fraction;
					this.grid = previous;
					this.next_grid = grid;
					this.previous_grid = null;
					this.way = [];
				} else if (progress === 0) {
					return;
				}
			}
			this._dx = this._dy = 0;
			this.caculatePos();
			this.pushRecovery = TD.exp_fps;
		},

		arrive: function () {
			this.previous_grid = this.grid;
			this.grid = this.next_grid;
			this.next_grid = null;
			this.checkFinish();
		},
		findWay: function () {
			var _this = this;
			var fw = new TD.FindWay(
				this.map.grid_x, this.map.grid_y,
				this.grid.mx, this.grid.my,
				this.map.exit.mx, this.map.exit.my,
				function (x, y) {
					return _this.map.checkPassable(x, y);
				}
			);
			this.way = fw.way;
			//delete fw;
		},

		/**
		 * 检查是否已到达终点
		 */
		checkFinish: function () {
			if (this.grid && this.map && this.grid == this.map.exit) {
				TD.life -= this.damage;
				TD.wave_damage += this.damage;
				if (TD.life <= 0) {
					TD.life = 0;
					TD.stage.gameover();
				} else {
					this.pause();
					this.del();
				}
			}
		},
		beAddToGrid: function (grid) {
			this.grid = grid;
			this.map = grid.map;
			this.cx = grid.cx;
			this.cy = grid.cy;

			this.grid.scene.addElement(this);
		},

		/**
		 * 取得朝向
		 * 即下一个格子在当前格子的哪边
		 *     0：上；1：右；2：下；3：左
		 */
		getToward: function () {
			if (!this.grid || !this.next_grid) return;
			if (this.grid.my < this.next_grid.my) {
				this.toward = 0;
			} else if (this.grid.mx < this.next_grid.mx) {
				this.toward = 1;
			} else if (this.grid.my > this.next_grid.my) {
				this.toward = 2;
			} else if (this.grid.mx > this.next_grid.mx) {
				this.toward = 3;
			}
		},

		/**
		 * 取得要去的下一个格子
		 */
		getNextGrid: function () {
			if (this.way.length == 0 ||
				Math.random() < 0.1 // 有 1/10 的概率自动重新寻路
			) {
				this.findWay();
			}

			var next_grid = this.way.shift();
			if (next_grid && !this.map.checkPassable(next_grid[0], next_grid[1])) {
				this.findWay();
				next_grid = this.way.shift();
			}

			if (!next_grid) {
				return;
			}

			this.next_grid = this.map.getGrid(next_grid[0], next_grid[1]);
//			this.getToward(); // 在这个版本中暂时没有用
		},

		/**
		 * 怪物前进的道路被阻塞（被建筑包围了）
		 */
		beBlocked: function () {
			if (this.is_blocked) return;

			this.is_blocked = true;
			TD.log("monster be blocked!");
		},

		step: function () {
			if (!this.is_valid || this.is_paused || !this.grid) return;

			var speedFactor = this.stepEffects();
			if (!this.is_valid || !speedFactor) return;

			if (!this.next_grid) {
				this.getNextGrid();

				/**
				 * 如果依旧找不着下一步可去的格子，说明当前怪物被阻塞了
				 */
				if (!this.next_grid) {
					this.beBlocked();
					return;
				}
			}

			if (this.cx == this.next_grid.cx && this.cy == this.next_grid.cy) {
				this.arrive();
			} else {
				// 移动到 next grid

				var dpx = this.next_grid.cx - this.cx,
					dpy = this.next_grid.cy - this.cy,
					sx = dpx < 0 ? -1 : 1,
					sy = dpy < 0 ? -1 : 1,
					speed = this.speed * TD.global_speed * speedFactor;

				if (Math.abs(dpx) < speed && Math.abs(dpy) < speed) {
					this.cx = this.next_grid.cx;
					this.cy = this.next_grid.cy;
					this._dx = speed - Math.abs(dpx);
					this._dy = speed - Math.abs(dpy);
				} else {
					this.cx += dpx == 0 ? 0 : sx * (speed + this._dx);
					this.cy += dpy == 0 ? 0 : sy * (speed + this._dy);
					this._dx = 0;
					this._dy = 0;
				}
			}

			this.caculatePos();
		},

		onEnter: function () {
			var msg,
				balloontip = this.scene.panel.balloontip;

			if (balloontip.el == this) {
				balloontip.hide();
				balloontip.el = null;
			} else {
				msg = this.getInfo();
				balloontip.msg(msg, this);
			}
		},

		onOut: function () {
//			if (this.scene.panel.balloontip.el == this) {
//				this.scene.panel.balloontip.hide();
//			}
		}
	};

	/**
	 * @param id {String}
	 * @param cfg {Object} 配置对象
	 *         至少需要包含以下项：
	 *         {
	 *			 life: 怪物的生命值
	 *			 shield: 怪物的防御值
	 *			 speed: 怪物的速度
	 *		 }
	 */
	TD.Monster = function (id, cfg) {
		cfg.on_events = ["enter", "out"];
		var monster = new TD.Element(id, cfg);
		TD.lang.mix(monster, monster_obj);
		monster._init(cfg);

		return monster;
	};


	/**
	 * 怪物死亡时的爆炸效果对象
	 */
	var explode_obj = {
		_init: function (cfg) {
			cfg = cfg || {};

			var rgb = TD.lang.rgb2Arr(cfg.color);
			this.cx = cfg.cx;
			this.cy = cfg.cy;
			this.r = cfg.r * _TD.retina;
			this.step_level = cfg.step_level;
			this.render_level = cfg.render_level;

			this.rgb_r = rgb[0];
			this.rgb_g = rgb[1];
			this.rgb_b = rgb[2];
			this.rgb_a = 1;

			this.wait = this.wait0 = TD.exp_fps * (cfg.time || 1);

			cfg.scene.addElement(this);
		},
		step: function () {
			if (!this.is_valid) return;

			this.wait--;
			this.r++;

			this.is_valid = this.wait > 0;
			this.rgb_a = this.wait / this.wait0;
		},
		render: function () {
			var ctx = TD.ctx;

			ctx.fillStyle = "rgba(" + this.rgb_r + "," + this.rgb_g + ","
				+ this.rgb_b + "," + this.rgb_a + ")";
			ctx.beginPath();
			ctx.arc(this.cx, this.cy, this.r, 0, Math.PI * 2, true);
			ctx.closePath();
			ctx.fill();
		}
	};

	/**
	 * @param id {String}
	 * @param cfg {Object} 配置对象
	 *         {
	 *			// 至少需要包含以下项：
	 * 			 cx: 中心 x 坐标
	 * 			 cy: 中心 y 坐标
	 * 			 r: 半径
	 * 			 color: RGB色彩，形如“#f98723”
	 * 			 scene: Scene 对象
	 * 			 step_level:
	 * 			 render_level:
	 *
	 * 			// 以下项可选：
	 * 			time: 持续时间，默认为 1，单位大致为秒（根据渲染情况而定，不是很精确）
	 *		 }
	 */
	TD.Explode = function (id, cfg) {
//		cfg.on_events = ["enter", "out"];
		var explode = new TD.Element(id, cfg);
		TD.lang.mix(explode, explode_obj);
		explode._init(cfg);

		return explode;
	};

}); // _TD.a.push end


