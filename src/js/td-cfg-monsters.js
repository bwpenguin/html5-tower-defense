/*
 * Copyright (c) 2011.
 *
 * Author: oldj <oldj.wu@gmail.com>
 * Blog: http://oldj.net/
 *
 * 本文件定义了怪物默认属性及渲染方法
 */


// _TD.a.push begin
_TD.a.push(function (TD) {

	/**
	 * 默认的怪物渲染方法
	 */
	var coats = ["#ad8064", "#b5715a", "#bf8557", "#9c725b", "#a5a189", "#c28166", "#a18868", "#cb9e66", "#8a9b8c"];

	var effectMarks = {
		burn: "#ffb16b", poison: "#cae981", wet: "#77dced",
		freeze: "#c6edff", chill: "#a3d7ff", stagger: "#ebc290",
		deepFreeze: "#e2f8ff", fracture: "#f2ae75", root: "#a6d286", kindling: "#e4bc78"
	};

	function defaultMonsterRender() {
		if (!this.is_valid || !this.grid) return;
		var ctx = TD.ctx;
		var scale = _TD.retina;
		var size = Math.max(5.2, this.r / scale);
		ctx.save();
		ctx.translate(this.cx, this.cy);
		ctx.scale(scale, scale);
		ctx.fillStyle = "#1a2119b5";
		ctx.beginPath();
		ctx.ellipse(1, size * 0.55, size, size * 0.7, 0, 0, Math.PI * 2);
		ctx.fill();

		ctx.save();
		ctx.rotate(Math.atan2(this._dy, this._dx) + Math.PI / 2);
		ctx.lineJoin = "round";
		ctx.lineWidth = 1.2;
		ctx.fillStyle = coats[this.idx] || coats[0];
		ctx.strokeStyle = "#302d24";
		ctx.beginPath();
		ctx.moveTo(0, -size);
		ctx.lineTo(size * 0.9, -size * 0.35);
		ctx.lineTo(size * 0.68, size * 0.75);
		ctx.lineTo(0, size * 0.95);
		ctx.lineTo(-size * 0.68, size * 0.75);
		ctx.lineTo(-size * 0.9, -size * 0.35);
		ctx.closePath();
		ctx.fill();
		ctx.stroke();
		ctx.fillStyle = "#5b493a";
		ctx.fillRect(-size * 0.55, size * 0.1, size * 1.1, size * 0.36);
		ctx.fillStyle = "#eee0bb";
		ctx.fillRect(-size * 0.45, -size * 0.52, size * 0.9, 1.5);
		ctx.restore();

		var marks = Object.keys(this.effects).filter(function (effect) { return effectMarks[effect]; });
		for (var i = 0; i < marks.length; i++) {
			var angle = Math.PI / 2 + (i - (marks.length - 1) / 2) * Math.PI / 3;
			ctx.beginPath();
			ctx.arc(0, 0, size + 2.5, angle - 0.38, angle + 0.38);
			ctx.strokeStyle = effectMarks[marks[i]];
			ctx.lineWidth = 1.7;
			ctx.stroke();
		}

		if (TD.show_monster_life) {
			var width = Math.max(12, size * 2);
			ctx.fillStyle = "#20271d";
			ctx.fillRect(-width / 2 - 1, -size - 5, width + 2, 4);
			ctx.fillStyle = this.life > this.life0 * 0.4 ? "#efbd75" : "#e77f64";
			ctx.fillRect(-width / 2, -size - 4, width * this.life / this.life0, 2);
		}
		ctx.restore();
	}

	/**
	 * 取得怪物的默认属性
	 * @param [monster_idx] {Number} 怪物的类型
	 * @return attributes {Object}
	 */
	TD.getDefaultMonsterAttributes = function (monster_idx) {

		var monster_attributes = [
			{
				// idx: 0
				name: "monster 1",
				desc: "最弱小的怪物",
				speed: 3,
				max_speed: 10,
				life: 50,
				damage: 1, // 到达终点后会带来多少点伤害（1 ~ 10）
				shield: 0,
				money: 5 // 消灭本怪物后可得多少金钱（可选）
			},
			{
				// idx: 1
				name: "monster 2",
				desc: "稍强一些的小怪",
				speed: 6,
				max_speed: 20,
				life: 50,
				damage: 2, // 到达终点后会带来多少点伤害（1 ~ 10）
				shield: 1
			},
			{
				// idx: 2
				name: "monster speed",
				desc: "速度较快的小怪",
				speed: 12,
				max_speed: 30,
				life: 50,
				damage: 3, // 到达终点后会带来多少点伤害（1 ~ 10）
				shield: 1
			},
			{
				// idx: 3
				name: "monster life",
				desc: "生命值很强的小怪",
				speed: 5,
				max_speed: 10,
				life: 500,
				damage: 3, // 到达终点后会带来多少点伤害（1 ~ 10）
				shield: 1
			},
			{
				// idx: 4
				name: "monster shield",
				desc: "防御很强的小怪",
				speed: 5,
				max_speed: 10,
				life: 50,
				damage: 3, // 到达终点后会带来多少点伤害（1 ~ 10）
				shield: 20
			},
			{
				// idx: 5
				name: "monster damage",
				desc: "伤害值很大的小怪",
				speed: 7,
				max_speed: 14,
				life: 50,
				damage: 10, // 到达终点后会带来多少点伤害（1 ~ 10）
				shield: 2
			},
			{
				// idx: 6
				name: "monster speed-life",
				desc: "速度、生命都较高的怪物",
				speed: 15,
				max_speed: 30,
				life: 100,
				damage: 3, // 到达终点后会带来多少点伤害（1 ~ 10）
				shield: 3
			},
			{
				// idx: 7
				name: "monster speed-2",
				desc: "速度很快的怪物",
				speed: 30,
				max_speed: 40,
				life: 30,
				damage: 4, // 到达终点后会带来多少点伤害（1 ~ 10）
				shield: 1
			},
			{
				// idx: 8
				name: "monster shield-life",
				desc: "防御很强、生命值很高的怪物",
				speed: 3,
				max_speed: 10,
				life: 300,
				damage: 5, // 到达终点后会带来多少点伤害（1 ~ 10）
				shield: 15
			}
		];

		if (typeof monster_idx == "undefined") {
			// 如果只传了一个参数，则只返回共定义了多少种怪物（供 td.js 中使用）
			return monster_attributes.length;
		}

		var attr = monster_attributes[monster_idx] || monster_attributes[0],
			attr2 = {};

		TD.lang.mix(attr2, attr);
		if (!attr2.render) {
			// 如果没有指定当前怪物的渲染方法
			attr2.render = defaultMonsterRender
		}

		return attr2;
	};


	/**
	 * 生成一个怪物列表，
	 * 包含 n 个怪物
	 * 怪物类型在 range 中指定，如未指定，则为随机
	 */
	TD.makeMonsters = function (n, range) {
		var a = [], count = 0, i, c, d, r, l = TD.monster_type_count;
		if (!range) {
			range = [];
			for (i = 0; i < l; i++) {
				range.push(i);
			}
		}

		while (count < n) {
			d = n - count;
			c = Math.min(
				Math.floor(Math.random() * d) + 1,
				3 // 同一类型的怪物一次最多出现 3 个，防止某一波中怪出大量高防御或高速度的怪
			);
			r = Math.floor(Math.random() * l);
			a.push([c, range[r]]);
			count += c;
		}

		return a;
	};


}); // _TD.a.push end
