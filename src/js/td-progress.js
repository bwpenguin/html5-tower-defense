/* Versioned checkpoints for the endless map and portable offline saves. */
_TD.a.push(function (TD) {
	var key = "woodland-defense.progress.v1";
	var sessionSave = null;

	function capture(stage, roster) {
		var map = stage.map;
		var scene = map.scene;
		return {
			version: 1,
			wave: scene.wave,
			roster: roster.map(function (group) { return group.slice(); }),
			wait: stage.wait_new_wave,
			life: TD.life,
			money: TD.money,
			score: TD.score,
			difficulty: TD.difficulty,
			waveDamage: TD.wave_damage,
			recover: (scene.panel.lifeToRecover || 0) + (TD.life_recover || 0),
			phase: TD.iframe % TD.exp_fps_eighth,
			speed: TD.playbackSpeed,
			unlimited: TD.unlimitedFunds,
			preset: scene.panel.routePreset,
			cooldowns: Object.assign({}, scene.skills.cooldowns),
			buildings: map.grids.filter(function (grid) { return grid.building; }).map(function (grid) {
				var tower = grid.building;
				return { x: grid.mx, y: grid.my, type: tower.type, level: tower.level,
					money: tower.money, killed: tower.killed, formation: !!tower.isFormationWall };
			})
		};
	}

	function integer(value, min, max) {
		return Number.isSafeInteger(value) && value >= min && value <= max;
	}

	function validate(data) {
		var limit = Number.MAX_SAFE_INTEGER;
		var stage = TD.stage;
		var map = stage.map;
		if (!data || data.version !== 1 || !integer(data.wave,0,limit) ||
			!integer(data.life,1,100) || !integer(data.money,0,limit) ||
			!integer(data.score,0,limit) || !integer(data.waveDamage,0,limit) ||
			!Number.isFinite(data.difficulty) || data.difficulty < 1 ||
			!integer(data.wait,0,stage.config.wait_new_wave) || !integer(data.recover,0,100) ||
			!integer(data.phase,0,TD.exp_fps_eighth-1) || !integer(data.speed,1,3) ||
			typeof data.unlimited !== "boolean" || ["loop","switchback"].indexOf(data.preset) < 0 ||
			!Array.isArray(data.buildings) || data.buildings.length > map.grids.length - 2 ||
			!Array.isArray(data.roster) || data.roster.length > stage.config.max_monsters_per_wave ||
			(data.wave === 0 && data.roster.length) ||
			!data.cooldowns || typeof data.cooldowns !== "object" || Array.isArray(data.cooldowns)) return false;

		var total = 0;
		var rosterValid = data.roster.every(function (group) {
			if (!Array.isArray(group) || group.length !== 2 || !integer(group[0],1,100) ||
				!integer(group[1],0,TD.monster_type_count-1)) return false;
			total += group[0];
			return total <= stage.config.max_monsters_per_wave;
		});
		if (!rosterValid) return false;

		if (!Object.keys(data.cooldowns).every(function (id) {
			var skill = TD.skillDefinitions.find(function (definition) { return definition.id === id; });
			return skill && integer(data.cooldowns[id],1,skill.cooldown * TD.exp_fps);
		})) return false;

		var types = ["wall","LMG","HMG","cannon","laser_gun"].concat(TD.elementalTypes);
		var occupied = new Set();
		var validBuildings = data.buildings.every(function (tower) {
			if (!tower || !integer(tower.x,0,map.grid_x-1) || !integer(tower.y,0,map.grid_y-1) ||
				types.indexOf(tower.type) < 0 || !integer(tower.level,0,2048) ||
				!integer(tower.money,0,limit) || !integer(tower.killed,0,limit) ||
				typeof tower.formation !== "boolean" || (tower.formation && tower.type !== "wall")) return false;
			var grid = map.getGrid(tower.x,tower.y);
			if (!grid.passable_flag || grid.is_entrance || grid.is_exit || occupied.has(grid)) return false;
			occupied.add(grid);
			return true;
		});
		return validBuildings && map.getRouteField(occupied, map.grids.filter(function (grid) {
			return grid.building;
		})).distance(map.entrance) >= 0;
	}

	function decode(text) {
		if (!text || text.length > 200000) return null;
		try {
			var data = JSON.parse(text);
			return validate(data) ? data : null;
		} catch (e) {
			return null;
		}
	}

	function read() {
		if (sessionSave) return sessionSave;
		try {
			return decode(localStorage.getItem(key));
		} catch (e) {
			return null;
		}
	}

	function store(data) {
		sessionSave = data;
		try {
			localStorage.setItem(key, JSON.stringify(data));
			return true;
		} catch (e) {
			return false;
		}
	}

	function description(data) {
		if (!data) return "暂无存档";
		if (!data.wave) return "备战存档";
		return data.roster.length ? "第 " + data.wave + " 波开打前" : "第 " + data.wave + " 波结束后的布阵";
	}

	function latest(stage) {
		var map = stage.map;
		var inBattle = map._wait_add_monsters || map._wait_add_monsters_arr.length ||
			map.anyMonster(function (monster) { return monster.is_valid; });
		return inBattle || map.scene.is_gameover ? stage.waveCheckpoint : capture(stage, []);
	}

	function restore(stage, data) {
		var map = stage.map;
		var scene = map.scene;
		map.grids.forEach(function (grid) {
			if (grid.building) grid.removeBuilding();
		});
		data.buildings.forEach(function (record) {
			var grid = map.getGrid(record.x, record.y);
			grid.addBuilding(record.type);
			var tower = grid.building;
			for (var level = 0; level < record.level; level++) tower.upgrade();
			tower.money = record.money;
			tower.killed = record.killed;
			tower.isFormationWall = record.formation;
		});
		map.checkHasWeapon();
		TD.life = data.life;
		TD.money = data.money;
		TD.score = data.score;
		TD.difficulty = data.difficulty;
		TD.wave_damage = data.waveDamage;
		TD.iframe = data.phase;
		TD.playbackSpeed = data.speed;
		TD.unlimitedFunds = data.unlimited;
		stage.wait_new_wave = data.wait;
		stage.waveCheckpoint = data.roster.length ? data : null;
		scene.wave = data.wave;
		scene.panel.routePreset = data.preset;
		scene.panel.lifeToRecover = data.recover;
		scene.skills.cooldowns = Object.assign({}, data.cooldowns);
		map.addMonsters2(data.roster.map(function (group) { return group.slice(); }));
		scene.pause();
	}

	function bind() {
		var dialog = document.getElementById("progress-dialog");
		var status = document.getElementById("progress-status");
		var code = document.getElementById("progress-code");
		var buttons = dialog.querySelectorAll("[data-progress]");
		var previousScene;
		var resume;

		function report(text) { status.textContent = text; }
		function load(data, imported) {
			if (!data || !validate(data)) {
				report("没有可读的存档。");
				return;
			}
			if (!window.confirm("读取存档将替换当前战局。继续吗？")) return;
			if (imported) store(data);
			TD.stage.clear();
			dialog.close();
			TD.start(data);
			TD.mouseHand(false);
		}

		dialog.addEventListener("close", function () {
			if (resume && TD.stage.map.scene === previousScene && !previousScene.is_gameover) previousScene.start();
		});
		Array.prototype.forEach.call(buttons, function (button) {
			button.onclick = function () {
				var action = button.dataset.progress;
				if (action === "load") {
					load(read());
				} else if (action === "import") {
					var data = decode(code.value);
					if (!data) return report("备份码无效或版本不兼容。");
					load(data, true);
				} else {
					var snapshot = latest(TD.stage);
					if (!snapshot) return report("当前没有可保存的战局。");
					if (!validate(snapshot)) return report("当前进度超出存档支持的范围。");
					if (action === "save") {
						var persistent = store(snapshot);
						report("已保存：" + description(snapshot) + (persistent ? "。" : "。当前只能保存在本页，请复制备份码。"));
						if (!persistent) code.value = JSON.stringify(snapshot);
					} else {
						code.value = JSON.stringify(snapshot);
						code.focus();
						code.select();
						report("已生成备份码：" + description(snapshot) + "。可复制或另存。");
					}
				}
			};
		});
		return function () {
			previousScene = TD.stage.map.scene;
			resume = previousScene.state === 1;
			if (resume) previousScene.pause();
			code.value = "";
			report(description(read()));
			dialog.showModal();
		};
	}

	var open;
	TD.Progress = {
		capture: capture,
		restore: restore,
		open: function () {
			if (!open) open = bind();
			open();
		}
	};
});
