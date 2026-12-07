/*
 * Copyright (c) 2011.
 *
 * Author: oldj <oldj.wu@gmail.com>
 * Blog: http://oldj.net/
 *
 * 本文件定义了建筑的参数、属性
 */

// _TD.a.push begin
_TD.a.push(function (TD) {

	// Elemental attack intervals are in seconds. Radii and push distances use cells.
	var elementalTowers = {
		thunder: { cost: 430, damage: 24, range: 4, interval: 1.55, radius: 2.2, color: "#decfff" },
		fire: { cost: 300, damage: 17, range: 3.5, interval: 1.35, radius: 1.4, color: "#ffc077" },
		frost: { cost: 220, damage: 9, range: 4.5, interval: 1.5, radius: 1.3, color: "#c6ecff" },
		poison: { cost: 260, damage: 14, range: 5, interval: 1.25, radius: 1.6, color: "#c6e77a" },
		wind: { cost: 270, damage: 11, range: 4.5, interval: 1.35, color: "#d9f1bb" },
		water: { cost: 200, damage: 9, range: 3.5, interval: 1.25, radius: 1.6, color: "#75d9ed" },
		earth: { cost: 460, damage: 32, range: 3, interval: 1.8, radius: 1.25, color: "#dfb68b" },
		wood: { cost: 250, damage: 6, range: 4, interval: 2.05, radius: 1.4, color: "#b2d68a" }
	};
	TD.elementalTypes = Object.keys(elementalTowers);

	/**
	 * 默认的升级规则
	 * @param old_level {Number}
	 * @param old_value {Number}
	 * @return new_value {Number}
	 */
	TD.default_upgrade_rule = function (old_level, old_value) {
		return old_value * 1.2;
	};

	/**
	 * 取得建筑的默认属性
	 * @param building_type {String} 建筑类型
	 */
	TD.getDefaultBuildingAttributes = function (building_type) {
		var element = elementalTowers[building_type];
		if (element) {
			return {
				element: element,
				damage: element.damage,
				range: element.range,
				max_range: Math.ceil(element.range + 3),
				speed: 3,
				max_speed: 7,
				life: 100,
				shield: 100,
				cost: element.cost
			};
		}

		var building_attributes = {
			// 路障
			"wall": {
				damage: 0,
				range: 0,
				speed: 0,
				bullet_speed: 0,
				life: 100,
				shield: 500,
				cost: 5
			},

			// 炮台
			"cannon": {
				damage: 12,
				range: 4,
				max_range: 8,
				speed: 2,
				bullet_speed: 6,
				life: 100,
				shield: 100,
				cost: 300,
				_upgrade_rule_damage: function (old_level, old_value) {
					return old_value * (old_level <= 10 ? 1.2 : 1.3);
				}
			},

			// 轻机枪
			"LMG": {
				damage: 5,
				range: 5,
				max_range: 10,
				speed: 3,
				bullet_speed: 6,
				life: 100,
				shield: 50,
				cost: 100
			},

			// 重机枪
			"HMG": {
				damage: 30,
				range: 3,
				max_range: 5,
				speed: 3,
				bullet_speed: 5,
				life: 100,
				shield: 200,
				cost: 800,
				_upgrade_rule_damage: function (old_level, old_value) {
					return old_value * 1.3;
				}
			},

			// 激光枪
			"laser_gun": {
				damage: 25,
				range: 6,
				max_range: 10,
				speed: 20,
//				bullet_speed: 10, // laser_gun 的 bullet_speed 属性没有用
				life: 100,
				shield: 100,
				cost: 2000
			}
		};

		return building_attributes[building_type] || {};
	};

}); // _TD.a.push end
