# HTML5 塔防游戏


 * Author: oldj
 * Email: oldj.wu@gmail.com
 * Blog: [http://oldj.net/](http://oldj.net/)
 * Source: https://github.com/oldj/html5-tower-defense
 * License: MIT


## 运行

用现代浏览器直接打开 `src/td.html` 或 `build/td.html`，即可游玩林地防线版。发布时可以复制整个 `build` 目录。

修改 `src` 后，在项目根目录运行 `npm install` 和 `npm run build`，即可更新发布目录。

或者查看[线上Demo](http://oldj.net/static/html5-tower-defense/td.html)。

暂停时仍可建造、升级和出售。开启「无限金币」即可免费建造和升级，关掉后恢复显示有限余额。

路障阵型提供 S 形折返和回形长廊。可先预览最短路线和费用，再一键布阵。系统会检查已有工事、行进中的敌军、出入口和资金。

## 说明

 1. 本游戏完全使用 HTML5 / JavaScript / CSS 实现，没有用到 Flash、SilverLight 等技术。
 2. 林地防线版使用本地图片绘制地形，Canvas 绘制工事、敌军和射程。
 3. 原版曾为 IE9 提供专门优化。


## 目录

    /build          压缩后的可发布的文件
    /screenshorts   屏幕截图
    /src            源码
        /css        样式表
        /js         JavaScripts 源文件
    /tools          小工具、脚本
    /README.md      本文件


## 作弊方法

为方便测试，本游戏内置了几个作弊方法，在命令行中执行如下命令即可：

 1. 增加 100 万金钱：`_TD.cheat="money+";`
 2. 难度增倍：`_TD.cheat="difficulty+";`
 3. 难度减半：`_TD.cheat="difficulty-";`
 4. 生命值恢复：`_TD.cheat="life+";`
 5. 生命值降为最低：`_TD.cheat="life-";`

注意，以上作弊方法主要是为测试设计，正常游戏过程中请酌情使用，否则可能会降低游戏乐趣。


## 更新历史

 - 2015-09-06 支持 retina 显示屏。
 - 2011-01-01 调整参数，同时根据网友建议，新建建筑时添加检查，禁止用建筑把怪物包围起来（v0.1.14）。
 - 2010-12-29 根据网友建议，增加生命自动恢复功能（每隔 5 波生命恢复 5 点，每隔 10 波生命恢复 10 点）。调整参数，减小了激光枪的射程，增强了重机枪的威力（v0.1.12）。
 - 2010-12-18 添加新武器“激光枪”（v0.1.8.0）。
 - 2010-12-12 暂停图片资源版本分支的开发，继续优化、开发圈圈版（v0.1.7.0）。
 - 2010-11-28 第一个图片资源版本（v0.2.1.3267）。
 - 2010-11-23 发布 [圈圈版（v0.1.6.2970）](http://oldj.net/article/html5-td-circle-version/)。
 - 2010-11-14 线上发布第一个版本。
 - 2010-11-11 开始编写这个游戏。


## 开发计划

 - 添加新武器“加农炮”，特性：击中怪物时会发生爆炸，造成面攻击。
 - 添加关卡编辑器。
 - 添加保存进度的功能。
