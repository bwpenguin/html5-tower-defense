/*
 * Copyright (c) 2011.
 * Author: oldj <oldj.wu@gmail.com>
 */

_TD.a.push(function (TD) {
	var standardOptions = [
		["LMG", "轻机枪", "远程 · 快速射击"],
		["cannon", "炮台", "中程 · 均衡火力"],
		["HMG", "重机枪", "近程 · 重型火力"],
		["laser_gun", "激光塔", "远程 · 持续伤害"],
		["wall", "路障", "封锁格子 · 引导敌军"]
	];

	function getBuildOptions() {
		return standardOptions.concat(TD.elementalTypes.map(function (type) {
			return [type, TD._t("building_name_" + type), TD._t("building_tag_" + type)];
		}));
	}

	function write(element, value) {
		value = String(value);
		if (element.textContent !== value) element.textContent = value;
	}

	function span(className, content) {
		var element = document.createElement("span");
		element.className = className;
		element.textContent = content;
		return element;
	}

	function bindInterface() {
		var groups = document.querySelectorAll("[data-build-group]");
		var lists = {
			standard: document.getElementById("build-list"),
			elemental: document.getElementById("element-list"),
			skills: document.getElementById("skill-list")
		};
		var ui = {
			stats: document.querySelectorAll("[data-stat]"),
			life: document.getElementById("life-fill"),
			currency: document.getElementById("currency-symbol"),
			routeSelect: document.getElementById("route-layout"),
			routeInfo: document.getElementById("route-info"),
			state: document.getElementById("battle-state"),
			board: document.getElementById("td-board"),
			orders: document.getElementById("orders-message"),
			selection: document.getElementById("selection-actions"),
			gameOver: document.getElementById("game-over"),
			summary: document.getElementById("game-over-summary"),
			pauseLabel: document.getElementById("pause-label"),
			commandTitle: document.getElementById("command-title"),
			commandHint: document.getElementById("command-hint"),
			skillList: lists.skills,
			skillCards: {},
			actions: {},
			cards: {},
			names: {},
			descriptions: {}
		};

		getBuildOptions().forEach(function (option) {
			var type = option[0];
			var button = document.createElement("button");
			var icon = document.createElement("canvas");
			var label = span("build-label", "");
			var attributes = TD.getDefaultBuildingAttributes(type);
			var cost = attributes.cost;
			button.type = "button";
			button.className = "build-card";
			button.dataset.tower = type;
			if (attributes.element) button.title = TD._t("building_intro_" + type, [cost]);
			button.setAttribute("aria-pressed", "false");
			icon.className = "build-art";
			icon.width = icon.height = 84;
			icon.setAttribute("aria-hidden", "true");
			TD.paintBuilding(icon.getContext("2d"), type, 42, 42, 2.4, -0.72);
			label.appendChild(span("build-title", option[1]));
			label.appendChild(span("build-description", option[2]));
			button.appendChild(icon);
			button.appendChild(label);
			button.appendChild(span("build-cost", "$" + cost));
			button.onclick = function () {
				var panel = TD.stage.current_act.current_scene.panel;
				if (!panel.scene.canBuild()) return;
				panel.notice = null;
				panel.shop[type].toggleSelected();
			};
			lists[attributes.element ? "elemental" : "standard"].appendChild(button);
			ui.cards[type] = { button: button, cost: cost };
			ui.names[type] = option[1];
			if (attributes.element) ui.descriptions[type] = option[2];
		});

		TD.skillDefinitions.forEach(function (skill) {
			var button = document.createElement("button");
			var state = span("skill-state", "");
			button.type = "button";
			button.className = "skill-card";
			button.dataset.skill = skill.id;
			button.style.setProperty("--skill-accent", skill.color);
			button.title = skill.detail + " · 冷却 " + skill.cooldown + " 秒";
			button.appendChild(span("skill-name", skill.name));
			button.appendChild(state);
			button.appendChild(span("skill-description", skill.detail));
			button.onclick = function () {
				var scene = TD.stage.current_act.current_scene;
				if (scene.skills.cast(skill.id)) scene.panel.report("已释放" + skill.name + "。");
			};
			lists.skills.appendChild(button);
			ui.skillCards[skill.id] = { button: button, state: state };
		});

		Array.prototype.forEach.call(groups, function (button) {
			button.onclick = function () {
				var group = this.dataset.buildGroup;
				if (!lists[group].hidden) return;
				var panel = TD.stage.current_act.current_scene.panel;
				if (TD.mode === "build") panel.act("cancel");
				Array.prototype.forEach.call(groups, function (choice) {
					var selected = choice.dataset.buildGroup === group;
					choice.setAttribute("aria-pressed", selected);
					lists[choice.dataset.buildGroup].hidden = !selected;
				});
				write(ui.commandTitle, group === "skills" ? "战斗技能" : "建造工事");
				write(ui.commandHint, group === "skills" ? "选择大招，立即释放" : "选择工事，再点击战场格子");
			};
		});

		Array.prototype.forEach.call(document.querySelectorAll("[data-action]"), function (button) {
			var action = button.dataset.action;
			ui.actions[action] = button;
			button.onclick = function () {
				TD.stage.current_act.current_scene.panel.act(action);
			};
		});

		ui.routeSelect.onchange = function () {
			var panel = TD.stage.current_act.current_scene.panel;
			panel.routePreset = this.value;
			panel.routeView = "preview";
			panel.notice = null;
		};

		document.addEventListener("keydown", function (event) {
			if (event.key === "Escape" && TD.mode === "build") {
				TD.stage.current_act.current_scene.panel.act("cancel");
			}
		});
		return ui;
	}

	TD.Panel = function (id, cfg) {
		var panel = new TD.Element(id, cfg);
		panel.scene = cfg.scene;
		panel.map = cfg.main_map;
		panel.shop = {};
		panel.routePreset = TD.defaultBarricadePreset;
		panel.routeView = null;
		var options = getBuildOptions();
		var columns = 4;
		var panelMap = new TD.Map("panel-map", {
			x: panel.scene.stage.width,
			scene: panel.scene,
			step_level: 1,
			render_level: 7,
			grid_x: columns,
			grid_y: Math.ceil(options.length / columns),
			grids_cfg: options.map(function (option, index) {
				return { pos: [index % columns, Math.floor(index / columns)], building: option[0] };
			})
		});
		panel.scene.panel_map = panelMap;
		panelMap.eachBuilding(function (building) {
			panel.shop[building.type] = building;
		});

		panel.balloontip = createTooltip(panel.scene);

		function actionButton() {
			return new TD.Element(null, { is_visiable: false });
		}

		// Building selection owns the available actions and their price descriptions.
		panel.btn_upgrade = actionButton();
		panel.btn_sell = actionButton();

		panel.report = function (message) {
			this.notice = { text: message, until: Date.now() + 3000 };
		};
		panel.getBarricadePlan = function () {
			var plan = this.cachedPlan;
			if (!plan || this.cachedPreset !== this.routePreset || this.cachedRevision !== this.map.layoutRevision) {
				plan = this.cachedPlan = this.map.getBarricadePlan(this.routePreset);
				this.cachedPreset = this.routePreset;
				this.cachedRevision = this.map.layoutRevision;
			}
			return plan;
		};
		panel.deployBarricades = function () {
			var plan = this.getBarricadePlan();
			var length = plan.path.length - 1;
			this.routeView = "preview";
			if (!plan.cells.length && !plan.removals.length) {
				this.report("该阵型的路障位置已全部布好。");
			} else if (length < 0) {
				this.report("这套阵型会堵住出入口，请调整已有工事或换一种阵型。");
			} else if (!plan.removals.length && length <= plan.currentLength) {
				this.report("当前阵型已让敌军绕行，这次布阵不会延长路线。");
			} else if (!this.map.monstersCanReachExit(plan.field)) {
				this.report("敌军占着拟建的位置或会被围住，等敌军走开后再试。");
			} else if (!TD.spend(plan.cost)) {
				this.report("资金不足，布设这套阵型需要 $" + plan.cost + "。");
			} else {
				if (TD.mode === "build") this.shop[this.map.pre_building.type].toggleSelected();
				this.map.applyBarricadePlan(plan);
				this.routeView = "deployed";
				var changes = "已布设 " + plan.cells.length + " 个路障";
				if (plan.removals.length) changes += "、撤下 " + plan.removals.length + " 个阵型路障";
				this.report(changes + "，最短路线 " + plan.currentLength + " → " + length + " 格。");
			}
		};
		panel.act = function (action) {
			var map = this.map;
			var active = this.scene.state === 1;
			var editable = this.scene.canBuild();
			if (action === "progress") {
				TD.Progress.open();
			} else if (action === "ranges") {
				map.show_all_ranges = !map.show_all_ranges;
			} else if (action === "unlimited" && editable) {
				TD.unlimitedFunds = !TD.unlimitedFunds;
				this.report(TD.unlimitedFunds ? "无限金币已开启，建造和升级免扣资金。" : "无限金币已关闭，当前资金 $" + TD.money + "。");
			} else if (action === "preview-route" && editable) {
				this.routeView = this.routeView ? null : "preview";
			} else if (action === "deploy-route" && editable) {
				this.deployBarricades();
			} else if (action === "cancel" && editable && TD.mode === "build") {
				this.shop[map.pre_building.type].toggleSelected();
				this.notice = null;
			} else if (action === "speed" && editable) {
				TD.playbackSpeed = TD.playbackSpeed % 3 + 1;
			} else if (action === "pause" && !this.scene.is_gameover) {
				if (active) {
					this.scene.pause();
					map.onOut();
					this.balloontip.hide();
				} else {
					this.scene.start();
				}
			} else if (action === "restart" && !active) {
				TD.stage.clear();
				TD.is_paused = true;
				TD.start();
				TD.mouseHand(false);
			} else if (editable && map.selected_building) {
				if (action === "upgrade") map.selected_building.tryToUpgrade();
				if (action === "sell") {
					map.selected_building.tryToSell();
					this.notice = null;
				}
			}
		};
		panel.step = function () {
			if (TD.life_recover) {
				this.lifeToRecover = TD.life_recover;
				this.report("据点正在恢复生命 +" + TD.life_recover);
				TD.life_recover = 0;
			}
			if (this.lifeToRecover && TD.iframe % TD.exp_fps_eighth === 0) {
				TD.life++;
				this.lifeToRecover--;
			}
		};
		panel.render = function () {
			updateInterface(this);
		};
		panel.addToScene(panel.scene, 1, 7);
		return panel;
	};

	function updateInterface(panel) {
		var ui = TD.interface || (TD.interface = bindInterface());
		var map = panel.map;
		var scene = panel.scene;
		var active = scene.state === 1;
		var editable = scene.canBuild();
		var state = "active";
		if (scene.is_gameover) state = "over";
		else if (!active) state = "paused";
		else if (!map.has_weapon && scene.wave === 0) state = "ready";
		var statuses = { ready: "待部署", active: "防守中", paused: "已暂停", over: "防线失守" };
		var equipped = TD.mode === "build" && map.pre_building;
		var selected = map.selected_building;
		var stats = {
			life: TD.life,
			money: TD.unlimitedFunds ? "∞" : TD.money,
			wave: scene.wave,
			score: TD.score,
			buildings: map.buildings.filter(function (building) { return building.is_valid; }).length
		};
		var message;
		var selectionActive = !!(editable && selected && panel.btn_upgrade.is_visiable);

		Array.prototype.forEach.call(ui.stats, function (element) {
			write(element, stats[element.dataset.stat]);
		});
		ui.currency.hidden = TD.unlimitedFunds;
		ui.life.style.width = Math.max(0, Math.min(TD.life, 100)) + "%";
		ui.state.dataset.state = state;
		write(ui.state, statuses[state]);
		Object.keys(ui.cards).forEach(function (type) {
			var card = ui.cards[type];
			card.button.disabled = !editable;
			card.button.dataset.unaffordable = !TD.canAfford(card.cost);
			card.button.setAttribute("aria-pressed", !!equipped && equipped.type === type);
		});

		ui.board.classList.toggle("is-building", !!equipped && editable);
		ui.actions.unlimited.disabled = !editable;
		ui.actions.unlimited.setAttribute("aria-pressed", TD.unlimitedFunds);
		updateRouteInterface(panel, ui, editable);
		if (!ui.skillList.hidden) updateSkillInterface(scene, ui);
		ui.actions.ranges.setAttribute("aria-pressed", !!map.show_all_ranges);
		var speedButton = ui.actions.speed;
		speedButton.disabled = !editable;
		speedButton.dataset.fast = TD.playbackSpeed > 1;
		speedButton.setAttribute("aria-label", "游戏速度 " + TD.playbackSpeed + " 倍，点击切换");
		write(speedButton, TD.playbackSpeed + "×");

		ui.actions.pause.dataset.state = state;
		ui.actions.pause.hidden = scene.is_gameover;
		ui.actions.restart.hidden = active || scene.is_gameover;
		ui.actions.cancel.hidden = !equipped || !editable;
		ui.gameOver.hidden = !scene.is_gameover;
		write(ui.pauseLabel, active ? "暂停" : "继续");
		if (scene.is_gameover) {
			write(ui.summary, "守至第 " + scene.wave + " 波 · 积分 " + TD.score);
		}

		ui.selection.hidden = !selectionActive;
		if (selectionActive) {
			write(ui.actions.upgrade, TD.unlimitedFunds ? "免费升级" : "升级 $" + selected.getUpgradeCost());
			write(ui.actions.sell, "出售 +$" + selected.getSellMoney());
			ui.actions.upgrade.title = panel.btn_upgrade.desc || "";
			ui.actions.sell.title = panel.btn_sell.desc || "";
		}

		if (state === "over") {
			message = "重新开始，部署新的防线。";
		} else if (panel.notice && panel.notice.until > Date.now()) {
			message = panel.notice.text;
		} else if (equipped) {
			var description = ui.descriptions[equipped.type];
			message = "已选" + ui.names[equipped.type] + (description ? "（" + description + "）" : "") + "，点击空地部署。";
		} else if (selected) {
			message = ui.names[selected.type] + " · " + selected.level + " 级" +
				(selected.is_weapon ? " · 射程 " + selected.range + " 格 · 击破 " + selected.killed : "");
		} else if (!active) {
			message = "战斗已暂停，仍可布阵、升级和出售。";
		} else if (state === "ready") {
			message = "建造第一座攻击塔，敌军就会开始进攻。";
		} else {
			message = "敌军会绕开工事。点击已部署的塔，可查看射程并升级。";
		}
		write(ui.orders, message);
	}

	function updateSkillInterface(scene, ui) {
		var skills = scene.skills;
		var active = scene.state === 1 && !scene.is_gameover;
		var hasTargets = active && skills.hasTargets();
		TD.skillDefinitions.forEach(function (skill) {
			var card = ui.skillCards[skill.id];
			var ticks = skills.cooldowns[skill.id] || 0;
			var ready = hasTargets && !ticks;
			card.button.disabled = !ready;
			card.button.dataset.ready = ready;
			var label = "就绪";
			if (scene.is_gameover) label = "战斗结束";
			else if (ticks) label = Math.ceil(ticks / TD.exp_fps) + " 秒";
			else if (!active) label = "已暂停";
			else if (!hasTargets) label = "等待敌军";
			write(card.state, label);
		});
	}

	function updateRouteInterface(panel, ui, editable) {
		var plan = panel.getBarricadePlan();
		var view = editable ? panel.routeView : null;
		var map = panel.map;
		var length = plan.path.length - 1;
		ui.routeSelect.disabled = !editable;
		if (ui.routeSelect.value !== panel.routePreset) ui.routeSelect.value = panel.routePreset;
		ui.actions["preview-route"].disabled = !editable;
		ui.actions["preview-route"].setAttribute("aria-pressed", !!view);
		write(ui.actions["preview-route"], view ? "隐藏" : "预览");
		ui.actions["deploy-route"].disabled = !editable;
		ui.routeInfo.dataset.unaffordable = !TD.canAfford(plan.cost);
		if (view === "preview") {
			map.routeOverlay = plan;
		} else if (view === "deployed") {
			map.routeOverlay = { path: plan.currentPath, cells: [] };
		} else {
			map.routeOverlay = null;
		}
		var summary = "阵型已部署 · 当前最短 " + plan.currentLength + " 格";
		if (plan.cells.length || plan.removals.length) {
			var price = TD.unlimitedFunds || plan.cost === 0 ? "免费" : "$" + plan.cost;
			var changes = "新增 " + plan.cells.length;
			if (plan.removals.length) changes += " / 撤下 " + plan.removals.length;
			summary = changes + " · " + price + " · " +
				(length < 0 ? "路线会被堵住" : plan.currentLength + " → " + length + " 格");
		}
		write(ui.routeInfo, summary);
	}

	function createTooltip(scene) {
		var tip = new TD.Element("panel-balloon-tip", { is_visiable: false });
		var scale = _TD.retina;
		var font = "500 " + 13 * scale + "px 'Microsoft YaHei UI', sans-serif";

		tip.msg = function (text, element) {
			if (!element || !element.cx || !element.cy) return;
			TD.ctx.save();
			TD.ctx.font = font;
			this.width = Math.min(scene.stage.width - 12 * scale, TD.ctx.measureText(text).width + 16 * scale);
			TD.ctx.restore();
			this.text = text;
			this.el = element;
			this.show();
		};
		tip.step = function () {
			if (this.el && !this.el.is_valid) this.hide();
		};
		tip.render = function () {
			if (!this.el || !this.el.is_valid) return;
			if (this.el.is_monster) {
				var info = this.el.getInfo();
				if (info !== this.text) this.msg(info, this.el);
			}
			var ctx = TD.ctx;
			var w = this.width;
			var h = 25 * scale;
			var x = Math.max(4 * scale, Math.min(this.el.cx + 10 * scale, scene.stage.width - w - 4 * scale));
			var y = this.el.cy - h - 6 * scale;
			if (y < 4 * scale) y = this.el.cy + 10 * scale;
			ctx.save();
			ctx.fillStyle = "#1c251e";
			ctx.strokeStyle = "#b5a477";
			ctx.lineWidth = scale;
			ctx.fillRect(x, y, w, h);
			ctx.strokeRect(x, y, w, h);
			ctx.fillStyle = "#f6edd6";
			ctx.font = font;
			ctx.textAlign = "left";
			ctx.textBaseline = "middle";
			ctx.fillText(this.text, x + 8 * scale, y + h / 2, w - 16 * scale);
			ctx.restore();
		};
		tip.addToScene(scene, 1, 9);
		return tip;
	}
});
