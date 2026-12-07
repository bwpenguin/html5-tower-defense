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

	TD._msg_texts = {
		"_cant_build": "不能在这儿修建",
		"_cant_pass": "怪物不能通过这儿",
		"entrance": "魔窟洞口 · 敌军起点",
		"exit": "城堡 · 防守终点",
		"not_enough_money": "金钱不足，需要 $${0}！",
		"wave_info": "第 ${0} 波",
		"panel_money_title": "金钱: ",
		"panel_score_title": "积分: ",
		"panel_life_title": "生命: ",
		"panel_building_title": "建筑: ",
		"panel_monster_title": "怪物: ",
		"building_name_wall": "路障",
		"building_name_cannon": "炮台",
		"building_name_LMG": "轻机枪",
		"building_name_HMG": "重机枪",
		"building_name_laser_gun": "激光炮",
		"building_name_thunder": "雷鸣塔",
		"building_tag_thunder": "连锁电击",
		"building_intro_thunder": "电弧最多命中三个敌军，跳跃伤害递减，浸湿敌军承受额外雷伤 ($${0})",
		"building_name_fire": "烈焰塔",
		"building_tag_fire": "范围穿甲灼烧",
		"building_intro_fire": "爆焰和持续灼烧都会伤害附近敌军，并无视护甲 ($${0})",
		"building_name_frost": "寒霜塔",
		"building_tag_frost": "范围冰冻",
		"building_intro_frost": "伤害并短暂冻结命中点附近的敌军，解冻后继续减速 ($${0})",
		"building_name_poison": "瘴毒塔",
		"building_tag_poison": "范围穿甲毒伤",
		"building_intro_poison": "命中伤害和持续毒伤都会波及附近敌军，并无视护甲 ($${0})",
		"building_name_wind": "旋风塔",
		"building_tag_wind": "沿路击退",
		"building_intro_wind": "沿敌军走过的路线击退目标，不穿过障碍 ($${0})",
		"building_name_water": "潮汐塔",
		"building_tag_water": "群体减速 · 导电",
		"building_intro_water": "潮水减速成群敌军，浸湿目标承受额外雷伤 ($${0})",
		"building_name_earth": "地震塔",
		"building_tag_earth": "范围破甲 · 眩晕",
		"building_intro_earth": "范围敌军护甲降低 30%，持续 2.5 秒，同时受到重击和短暂眩晕 ($${0})",
		"building_name_wood": "蔓藤塔",
		"building_tag_wood": "范围缠绕 · 火伤加深",
		"building_intro_wood": "范围缠绕约 0.6 秒，命中敌军受到的火伤提高 25%，持续 2.5 秒，重复命中刷新时长 ($${0})",
		"building_info": "${0}: 等级 ${1}，攻击 ${2}，速度 ${3}，射程 ${4}，战绩 ${5}",
		"building_info_wall": "${0}",
		"building_intro_wall": "路障 可以阻止怪物通过 ($${0})",
		"building_intro_cannon": "炮台 射程、杀伤力较为平衡 ($${0})",
		"building_intro_LMG": "轻机枪 射程较远，杀伤力一般 ($${0})",
		"building_intro_HMG": "重机枪 快速射击，威力较大，射程一般 ($${0})",
		"building_intro_laser_gun": "激光枪 伤害较大，命中率 100% ($${0})",
		"click_to_build": "左键点击建造 ${0} ($${1})",
		"upgrade": "升级 ${0} 到 ${1} 级，需花费 $${2}。",
		"sell": "出售 ${0}，可获得 $${1}",
		"upgrade_success": "升级成功，${0} 已升级到 ${1} 级！下次升级需要 $${2}。",
		"monster_info": "怪物: 生命 ${0}，防御 ${1}，速度 ${2}，伤害 ${3}",
		"button_upgrade_text": "升级",
		"button_sell_text": "出售",
		"button_start_text": "开始",
		"button_restart_text": "重新开始",
		"button_pause_text": "暂停",
		"button_continue_text": "继续",
		"button_pause_desc_0": "游戏暂停",
		"button_pause_desc_1": "游戏继续",
		"blocked": "不能在这儿修建建筑，起点与终点之间至少要有一条路可到达！",
		"monster_be_blocked": "不能在这儿修建建筑，有怪物被围起来了！",
		"entrance_or_exit_be_blocked": "不能在起点或终点处修建建筑！",
		"_": "ERROR"
	};

	TD._t = TD.translate = function (k, args) {
		args = (typeof args == "object" && args.constructor == Array) ? args : [];
		var msg = this._msg_texts[k] || this._msg_texts["_"],
			i,
			l = args.length;
		for (i = 0; i < l; i++) {
			msg = msg.replace("${" + i + "}", args[i]);
		}

		return msg;
	};


}); // _TD.a.push end
