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

	var _default_wait_clearInvalidElements = 20;

	// Rotate the upper half around the board center to form the lower half.
	function symmetricRows(top) {
		var bottom = top.slice().reverse().map(function (row) {
			return row.split("").reverse().join("");
		});
		return top.concat(bottom);
	}

	TD.defaultBarricadePreset = "switchback";
	var barricadeRows = {
		switchback: symmetricRows([
			"................",
			"................",
			"................",
			"#############...",
			"................",
			"................",
			"...#############",
			"................"
		]),
		loop: symmetricRows([
			".#..............",
			".#..............",
			".#..............",
			".#.###########..",
			".#.#..........#.",
			".#.#..#######.#.",
			".#.#..#.....#.#.",
			".#.#..#..#..#.#."
		])
	};

	// map 对象的属性、方法。注意属性中不要有数组、对象等
	// 引用属性，否则多个实例的相关属性会发生冲突
	var map_obj = {
		_init: function (cfg) {
			cfg = cfg || {};
			this.grid_x = cfg.grid_x || 10;
			this.grid_y = cfg.grid_y || 10;
			this.x = cfg.x || 0;
			this.y = cfg.y || 0;
			this.width = this.grid_x * TD.grid_size;
			this.height = this.grid_y * TD.grid_size;
			this.x2 = this.x + this.width;
			this.y2 = this.y + this.height;
			this.grids = [];
			this.layoutRevision = 0;
			this.entrance = this.exit = null;
			this.buildings = [];
			this.monsters = [];
			this.bullets = [];
			this.scene = cfg.scene;
			this.is_main_map = !!cfg.is_main_map;
			this.select_hl = TD.MapSelectHighLight(this.id + "-hl", {
				map: this
			});
			this.select_hl.addToScene(this.scene, 1, 9);
			this.selected_building = null;
			this._wait_clearInvalidElements = _default_wait_clearInvalidElements;
			this._wait_add_monsters = 0;
			this._wait_add_monsters_arr = [];

			// 下面添加相应的格子
			var i, l = this.grid_x * this.grid_y,
				grid_data = cfg["grid_data"] || [],
				d, grid;

			for (i = 0; i < l; i++) {
				d = grid_data[i] || {};
				d.mx = i % this.grid_x;
				d.my = Math.floor(i / this.grid_x);
				d.map = this;
				d.step_level = this.step_level;
				d.render_level = this.render_level;
				grid = new TD.Grid(this.id + "-grid-" + d.mx + "-" + d.my, d);
				this.grids.push(grid);
			}

			if (cfg.entrance && cfg.exit && !TD.lang.arrayEqual(cfg.entrance, cfg.exit)) {
				this.entrance = this.getGrid(cfg.entrance[0], cfg.entrance[1]);
				this.entrance.is_entrance = true;
				this.exit = this.getGrid(cfg.exit[0], cfg.exit[1]);
				this.exit.is_exit = true;
			}

			var _this = this;
			if (cfg.grids_cfg) {
				TD.lang.each(cfg.grids_cfg, function (obj) {
					var grid = _this.getGrid(obj.pos[0], obj.pos[1]);
					if (!grid) return;
					if (!isNaN(obj.passable_flag))
						grid.passable_flag = obj.passable_flag;
					if (!isNaN(obj.build_flag))
						grid.build_flag = obj.build_flag;
					if (obj.building) {
						grid.addBuilding(obj.building);
					}
				});
			}
		},

		/**
		 * 检查地图中是否有武器（具备攻击性的建筑）
		 * 因为第一波怪物只有在地图上有了第一件武器后才会出现
		 */
		checkHasWeapon: function () {
			this.has_weapon = (this.anyBuilding(function (obj) {
				return obj.is_valid && obj.is_weapon;
			}) != null);
		},

		/**
		 * 取得指定位置的格子对象
		 * @param mx {Number} 地图上的坐标 x
		 * @param my {Number} 地图上的坐标 y
		 */
		getGrid: function (mx, my) {
			var p = my * this.grid_x + mx;
			return this.grids[p];
		},

		anyMonster: function (f) {
			return TD.lang.any(this.monsters, f);
		},
		anyBuilding: function (f) {
			return TD.lang.any(this.buildings, f);
		},
		anyBullet: function (f) {
			return TD.lang.any(this.bullets, f);
		},
		eachBuilding: function (f) {
			TD.lang.each(this.buildings, f);
		},
		eachMonster: function (f) {
			TD.lang.each(this.monsters, f);
		},
		eachBullet: function (f) {
			TD.lang.each(this.bullets, f);
		},

		/**
		 * 预建设
		 * @param building_type {String}
		 */
		preBuild: function (building_type) {
			TD.mode = "build";
			if (this.pre_building) {
				this.pre_building.remove();
			}

			this.pre_building = new TD.Building(this.id + "-" + "pre-building-" + TD.lang.rndStr(), {
				type: building_type,
				map: this,
				is_pre_building: true
			});
			this.scene.addElement(this.pre_building, 1, this.render_level + 1);
			//this.show_all_ranges = true;
		},

		/**
		 * 退出预建设状态
		 */
		cancelPreBuild: function () {
			TD.mode = "normal";
			if (this.pre_building) {
				this.pre_building.remove();
			}
			//this.show_all_ranges = false;
		},

		/**
		 * 清除地图上无效的元素
		 */
		clearInvalidElements: function () {
			if (this._wait_clearInvalidElements > 0) {
				this._wait_clearInvalidElements--;
				return;
			}
			this._wait_clearInvalidElements = _default_wait_clearInvalidElements;

			var a = [];
			TD.lang.shift(this.buildings, function (obj) {
				if (obj.is_valid)
					a.push(obj);
			});
			this.buildings = a;

			a = [];
			TD.lang.shift(this.monsters, function (obj) {
				if (obj.is_valid)
					a.push(obj);
			});
			this.monsters = a;

			a = [];
			TD.lang.shift(this.bullets, function (obj) {
				if (obj.is_valid)
					a.push(obj);
			});
			this.bullets = a;
		},

		/**
		 * 在地图的入口处添加一个怪物
		 * @param monster 可以是数字，也可以是 monster 对象
		 */
		addMonster: function (monster) {
			if (!this.entrance) return;
			if (typeof monster == "number") {
				monster = new TD.Monster(null, {
					idx: monster,
					difficulty: TD.difficulty,
					step_level: this.step_level,
					render_level: this.render_level + 2
				});
			}
			this.entrance.addMonster(monster);
		},

		/**
		 * 在地图的入口处添加 n 个怪物
		 * @param n
		 * @param monster
		 */
		addMonsters: function (n, monster) {
			this._wait_add_monsters = n;
			this._wait_add_monsters_objidx = monster;
		},

		/**
		 * arr 的格式形如：
		 *     [[1, 0], [2, 5], [3, 6], [10, 4]...]
		 */
		addMonsters2: function (arr) {
			this._wait_add_monsters_arr = arr;
		},

		/**
		 * 检查地图的指定格子是否可通过
		 * @param mx {Number}
		 * @param my {Number}
		 */
		checkPassable: function (mx, my) {
			var grid = this.getGrid(mx, my);
			return (grid != null && grid.passable_flag == 1 && grid.build_flag != 2);
		},

		getRouteField: function (newWalls, removedWalls) {
			var map = this;
			var walls = new Set(newWalls);
			var cleared = new Set(removedWalls);
			var width = map.grid_x;
			var height = map.grid_y;
			var distances = new Int16Array(width * height);
			distances.fill(-1);

			function index(grid) {
				return grid.my * width + grid.mx;
			}
			function neighbors(grid) {
				var x = grid.mx;
				var y = grid.my;
				var result = [];
				if (x < width - 1) result.push(map.getGrid(x + 1, y));
				if (y < height - 1) result.push(map.getGrid(x, y + 1));
				if (x > 0) result.push(map.getGrid(x - 1, y));
				if (y > 0) result.push(map.getGrid(x, y - 1));
				return result;
			}
			function distance(grid) {
				return grid ? distances[index(grid)] : -1;
			}

			// Search outwards from the exit once to check every active enemy's route.
			var queue = [map.exit];
			distances[index(map.exit)] = 0;
			for (var i = 0; i < queue.length; i++) {
				var current = queue[i];
				neighbors(current).forEach(function (grid) {
					if (distance(grid) < 0 && !walls.has(grid) &&
						(cleared.has(grid) || map.checkPassable(grid.mx, grid.my))) {
						distances[index(grid)] = distance(current) + 1;
						queue.push(grid);
					}
				});
			}

			return {
				distance: distance,
				path: function (from) {
					if (distance(from) < 0) return [];
					var path = [from];
					while (distance(from) > 0) {
						var remaining = distance(from);
						from = neighbors(from).find(function (grid) {
							return distance(grid) === remaining - 1;
						});
						path.push(from);
					}
					return path;
				}
			};
		},

		monstersCanReachExit: function (field) {
			return !this.anyMonster(function (monster) {
				return monster.is_valid && (
					field.distance(monster.grid) < 0 ||
					(monster.next_grid && field.distance(monster.next_grid) < 0)
				);
			});
		},

		getBarricadePlan: function (preset) {
			var rows = barricadeRows[preset];
			var cells = [];
			var removals = [];
			this.grids.forEach(function (grid) {
				var inPreset = rows[grid.my] && rows[grid.my][grid.mx] === "#";
				if (inPreset && grid.passable_flag && grid.build_flag === 1 && !grid.is_entrance && !grid.is_exit) {
					cells.push(grid);
				} else if (!inPreset && grid.building && grid.building.isFormationWall && grid.building.level === 0) {
					removals.push(grid);
				}
			});
			var current = this.getRouteField([]);
			var field = cells.length || removals.length ? this.getRouteField(cells, removals) : current;
			return {
				cells: cells,
				removals: removals,
				cost: cells.length * TD.getDefaultBuildingAttributes("wall").cost,
				currentLength: current.distance(this.entrance),
				currentPath: current.path(this.entrance),
				path: field.path(this.entrance),
				field: field
			};
		},

		applyBarricadePlan: function (plan) {
			var selected = this.selected_building;
			if (selected && plan.removals.indexOf(selected.grid) !== -1) selected.toggleSelected();
			plan.removals.forEach(function (grid) { grid.removeBuilding(); });
			plan.cells.forEach(function (grid) {
				grid.addBuilding("wall");
				grid.building.isFormationWall = true;
			});
		},

		step: function () {
			this.clearInvalidElements();

			if (this._wait_add_monsters > 0) {
				this.addMonster(this._wait_add_monsters_objidx);
				this._wait_add_monsters--;
			} else if (this._wait_add_monsters_arr.length > 0) {
				var a = this._wait_add_monsters_arr.shift();
				this.addMonsters(a[0], a[1]);
			}
		},

		render: function () {
			if (!this.is_main_map) return;
			var ctx = TD.ctx;
			var step = TD.grid_size;
			var scale = _TD.retina;
			ctx.save();
			ctx.fillStyle = "rgba(26, 34, 23, 0.22)";
			ctx.fillRect(this.x, this.y, this.width, this.height);
			ctx.strokeStyle = "rgba(238, 226, 178, 0.26)";
			ctx.lineWidth = 0.8 * scale;
			ctx.beginPath();
			for (var col = 1; col < this.grid_x; col++) {
				var x = this.x + col * step;
				ctx.moveTo(x, this.y);
				ctx.lineTo(x, this.y2);
			}
			for (var row = 1; row < this.grid_y; row++) {
				var y = this.y + row * step;
				ctx.moveTo(this.x, y);
				ctx.lineTo(this.x2, y);
			}
			ctx.stroke();

			if (this.routeOverlay) drawBarricadeRoute(ctx, this.routeOverlay);

			var preview = TD.mode === "build" && this.pre_building;
			if (this.show_all_ranges || preview) {
				this.eachBuilding(function (building) {
					if (building.is_valid && building.is_weapon && !building.is_selected) {
						drawRange(ctx, building, "rgba(112, 194, 171, 0.055)", "rgba(145, 221, 197, 0.55)");
					}
				});
			}
			if (this.selected_building && this.selected_building.is_weapon) {
				drawRange(ctx, this.selected_building, "rgba(237, 191, 111, 0.12)", "#eac887");
			}
			if (preview && preview.is_visiable && preview.is_weapon && preview.grid) {
				drawRange(ctx, preview, "rgba(237, 191, 111, 0.13)", "#f4d08b");
			}

			this.grids.forEach(function (grid) {
				if (grid.is_entrance || grid.is_exit || !grid.passable_flag || !grid.build_flag) {
					TD.paintLandmark(grid);
				}
				if (grid.is_hover && !grid.building) {
					var available = !preview || (grid.passable_flag && grid.build_flag && !grid.is_entrance && !grid.is_exit);
					ctx.fillStyle = available ? "#f1d99739" : "#e17b6948";
					ctx.strokeStyle = available ? "#f4d08b" : "#ea9b84";
					ctx.lineWidth = scale;
					ctx.fillRect(grid.x + scale, grid.y + scale, step - 2 * scale, step - 2 * scale);
					ctx.strokeRect(grid.x + scale, grid.y + scale, step - 2 * scale, step - 2 * scale);
				}
			});
			ctx.restore();
		},

		/**
		 * 鼠标移出地图事件
		 */
		onOut: function () {
			if (this.is_main_map && this.pre_building)
				this.pre_building.hide();
		}
	};

	/**
	 * @param id {String} 配置对象
	 * @param cfg {Object} 配置对象
	 *         至少需要包含以下项：
	 *         {
	 *			 grid_x: 宽度（格子）,
	 *			 grid_y: 高度（格子）,
	 *			 scene: 属于哪个场景,
	 *		 }
	 */
	TD.Map = function (id, cfg) {
		// map 目前只需要监听 out 事件
		// 虽然只需要监听 out 事件，但同时也需要监听 enter ，因为如果
		// 没有 enter ，out 将永远不会被触发
		cfg.on_events = ["enter", "out"];
		var map = new TD.Element(id, cfg);
		TD.lang.mix(map, map_obj);
		map._init(cfg);

		return map;
	};


	/**
	 * 地图选中元素高亮边框对象
	 */
	var map_selecthl_obj = {
		_init: function (cfg) {
			this.map = cfg.map;
			this.width = TD.grid_size;
			this.height = TD.grid_size;
			this.is_visiable = false;
		},
		show: function (grid) {
			this.x = grid.x;
			this.y = grid.y;
			this.is_visiable = true;
		},
		render: function () {
			if (!this.map.is_main_map) return;
			var ctx = TD.ctx;
			var scale = _TD.retina;
			ctx.save();
			ctx.lineWidth = 1.6 * scale;
			ctx.strokeStyle = "#f4d08b";
			ctx.strokeRect(this.x + scale, this.y + scale, this.width - 2 * scale, this.height - 2 * scale);
			ctx.restore();
		}
	};

	/**
	 * 地图选中的高亮框
	 * @param id {String} 至少需要包含
	 * @param cfg {Object} 至少需要包含
	 *      {
	 *          map: map 对象
	 *      }
	 */
	TD.MapSelectHighLight = function (id, cfg) {
		var map_selecthl = new TD.Element(id, cfg);
		TD.lang.mix(map_selecthl, map_selecthl_obj);
		map_selecthl._init(cfg);

		return map_selecthl;
	};


	function drawBarricadeRoute(ctx, overlay) {
		var scale = _TD.retina;
		ctx.save();
		var path = overlay.path;
		if (path.length > 1) {
			ctx.beginPath();
			ctx.moveTo(path[0].cx, path[0].cy);
			for (var i = 1; i < path.length; i++) ctx.lineTo(path[i].cx, path[i].cy);
			ctx.lineJoin = "round";
			ctx.lineCap = "round";
			ctx.lineWidth = 3.6 * scale;
			ctx.strokeStyle = "#1d3a31";
			ctx.stroke();
			ctx.lineWidth = 1.8 * scale;
			ctx.strokeStyle = "#97e2c4";
			ctx.setLineDash([5 * scale, 4 * scale]);
			ctx.stroke();
			ctx.setLineDash([]);
		}
		ctx.strokeStyle = "#e9c681";
		ctx.lineWidth = scale;
		overlay.cells.forEach(function (grid) {
			TD.paintBuilding(ctx, "wall", grid.cx, grid.cy, scale, 0, 0.56);
			ctx.strokeRect(grid.x + scale, grid.y + scale, grid.width - 2 * scale, grid.height - 2 * scale);
		});
		ctx.restore();
	}

	function drawRange(ctx, building, fill, stroke) {
		ctx.save();
		ctx.lineWidth = _TD.retina;
		ctx.fillStyle = fill;
		ctx.strokeStyle = stroke;
		ctx.setLineDash([4 * _TD.retina, 3 * _TD.retina]);
		ctx.beginPath();
		ctx.arc(building.cx, building.cy, building.range_px, 0, Math.PI * 2);
		ctx.fill();
		ctx.stroke();
		ctx.restore();
	}
}); // _TD.a.push end
