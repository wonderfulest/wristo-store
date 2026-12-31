// Compose standard editor expressions, keeping literals separate from token codes.
export function tokenExamples(zh: boolean) {
  const text = (cn: string, en: string) => zh ? cn : en
  const label = (cn: string, en: string, code: string, suffix = '') =>
    JSON.stringify(text(cn, en) + ' ') + ' + (' + code + ')' + (suffix ? ' + ' + JSON.stringify(suffix) : '')
  const join = (...parts: string[]) => parts.join(' + " " + ')
  const group = (cn: string, en: string, items: string[]) => ({ title: text(cn, en), items })
  const heart = label('心率', 'HR', 'ds9')
  const rest = label('静息', 'Rest HR', 'ds14')
  const stress = label('压力', 'Stress', 'ds331')
  const body = label('能量', 'Body Battery', 'ds330')
  const recovery = label('恢复', 'Recovery', 'ds332', 'h')
  const steps = label('步数', 'Steps', 'ai12')
  const calories = label('热量', 'Cal', 'ai4')
  const temp = label('气温', 'Temp', 'w10', '°')
  const rain = label('降雨', 'Rain', 'w08', '%')
  const humidity = label('湿度', 'RH', 'w09', '%')
  const range = '(w05) + "°-" + (w04) + "°"'
  const battery = label('电量', 'Battery', 'ds3', '%')
  const shortBattery = label('电', 'Bat', 'ds3', '%')
  const notices = label('通知', 'Alerts', 'ds2')
  const altitude = label('海拔', 'Alt', 'ds8')
  const clock = (name: string, code: string) =>
    '"' + name + ' " + ((' + code + ') / 3600).format("%02d") + ":" + (((' + code + ') % 3600) / 60).format("%02d")'
  const next = '(cn2.3) + (cn2.4)'
  const festival = '(cn2.1) + (cn2.2)'
  const year = '(cn3) + "年"'
  const zodiac = '(cn3) + (cn4.1)'
  const day = '(cn3.3) + "日"'
  const date = '(cn5.1) + (cn5.3)'
  return [
    group('健康与恢复', 'Health & recovery', [
      heart, rest, stress, body, recovery, label('最高', 'Max HR', 'ds9.1'), label('最低', 'Min HR', 'ds9.2'),
      join(heart, stress), join(heart, rest), text('"心率 " + ', '"HR " + ') + '(ds9.2) + "-" + (ds9.1)',
      join(body, stress), join(body, recovery), join(label('最高', 'Max', 'ds9.1'), label('最低', 'Min', 'ds9.2')),
    ]),
    group('运动与目标', 'Activity & goals', [
      steps, label('目标', 'Goal', 'ai13'), label('距离', 'Dist', 'ai5'), calories,
      steps + ' + "/" + (ai13)',
      text('"步数 "', '"Steps "') + ' + ((ai12) / 1000).format("%.1f") + "K"',
      text('"达成 "', '"Goal "') + ' + ((ai12) * 100 / (ai13)).format("%.0f") + "%"',
      label('距离', 'Dist', 'ai5') + '.format("%.1f") + (ai5u)',
      join(steps, label('楼层', 'Floors', 'ai6')), join(label('上楼', 'Up', 'ai6'), label('下楼', 'Down', 'ai8')),
      join(calories, heart), join(label('步', 'Steps', 'ai12'), label('卡', 'Cal', 'ai4')),
      heart + ' + " | " + ' + label('步', 'Steps', 'ai12'),
    ]),
    group('天气', 'Weather', [
      temp, rain, humidity, label('最高', 'High', 'w04', '°'), label('最低', 'Low', 'w05', '°'), range,
      join(label('低', 'Lo', 'w05', '°'), label('高', 'Hi', 'w04', '°')),
      join(range, label('当前', 'Now', 'w10', '°')), join(temp, humidity), join(temp, rain),
      join(humidity, rain), join(label('紫外线', 'UV', 'w16'), rain),
      text('"温差 "', '"Range "') + ' + ((w04) - (w05)).format("%d") + "°"',
      text('"气压 "', '"Pressure "') + ' + ((w15) / 100).format("%.0f") + "hPa"',
    ]),
    group('未来天气', 'Forecast', [
      label('下小时', '+1h', 'wh10.1', '°'), label('三小时后', '+3h', 'wh10.3', '°'),
      label('明日', 'Tomorrow', 'wd05.1') + ' + "°-" + (wd04.1) + "°"',
      label('明日降雨', 'Rain tomorrow', 'wd08.1', '%'),
      join(label('今', 'Now', 'w10', '°'), label('明高', 'High tomorrow', 'wd04.1', '°')),
    ]),
    group('设备与续航', 'Device & battery', [
      battery, notices, join(battery, notices),
      text('"续航 " + ((ds3.3) / 86400).format("%.1f") + "天"', '"Battery " + ((ds3.3) / 86400).format("%.1f") + "d"'),
      join(shortBattery, label('能', 'BB', 'ds330')), join(shortBattery, label('心', 'HR', 'ds9')),
      join(shortBattery, label('温', 'Temp', 'w10', '°')),
      temp + ' + " | " + ' + shortBattery, stress + ' + " | " + ' + body,
    ]),
    group('户外与日照', 'Outdoors & daylight', [
      altitude, label('海拔', 'Alt', 'ds8') + ' + (ds8u)', join(altitude, temp), join(altitude, heart), join(altitude, rain),
      text('"气压 "', '"Barometer "') + ' + ((ds11) / 100).format("%.0f") + "hPa"',
      clock(text('日出', 'Sunrise'), 'as2'), clock(text('日落', 'Sunset'), 'as2.1'),
      text('"白昼 "', '"Daylight "') + ' + ((as2.4) / 3600).format("%.1f") + "h"',
    ]),
    group('日期与时区', 'Date & time zone', [
      text('(tm1) + "年" + (tm2) + "月" + (tm3) + "日"', '(tm1) + "-" + (tm2).format("%02d") + "-" + (tm3).format("%02d")'),
      '(tm1) + "." + (tm2).format("%02d") + "." + (tm3).format("%02d")',
      '(tm2).format("%02d") + "/" + (tm3).format("%02d")',
      join(text('(tm2) + "月" + (tm3) + "日"', '(tm2) + "/" + (tm3)'), '(w10) + "°"'),
      label('第二时区', 'Zone 2', 'tm12'),
    ]),
    group('农历日期', 'Lunar dates', [
      '(cn1)', label('农历', 'Lunar', 'cn1'), join('(cn1)', '(cn5.5)'), join(year, '(cn1)'),
      join('(cn4.1)', '(cn1)'), join(zodiac, '(cn1)'), '(cn1.2) + (cn1)', join('(cn1)', '(cn4.3)'),
    ]),
    group('二十四节气', '24 solar terms', [
      '(cn2.3)', next, '(cn2.5)', label('节气', 'Term', 'cn2.5'),
      join('(cn1)', '(cn2.5)'), join('(cn1)', next), join('(cn2.5)', '(cn4.3)'),
    ]),
    group('七十二候', '72 seasonal signs', [
      '(cn2.6)', '(cn2.5) + " · " + (cn2.6)', join('(cn2.5)', '(cn2.6)'), '(cn2.5) + "｜" + (cn2.6)',
      join('(cn1)', '(cn2.6)'), '(cn4.3) + " · " + (cn2.6)', join('(cn1)', '(cn2.5)', '(cn2.6)'),
    ]),
    group('天干地支', 'Heavenly stems & earthly branches', [
      year, zodiac, '(cn3.1) + "年 " + (cn3.2) + "月"', '(cn3.2) + "月 " + (cn3.3) + "日"',
      join(day, '(cn4.3)'), join(day, '(cn3.4) + "时"'), join('(cn3.1)', '(cn3.2)', '(cn3.3)', '(cn3.4)'),
      '(cn3.1) + "年"', '(cn3.2) + "月"', day,
    ]),
    group('生肖与时辰', 'Chinese zodiac & traditional hours', [
      '(cn4.1)', '(cn4.3)', label('生肖', 'Zodiac', 'cn4'), join('(cn4.1)', '(cn4.3)'),
      join(zodiac, '(cn4.3)'), join('(cn1.6)', '(cn4.3)'), '(cn1) + " · " + (cn4.3)',
    ]),
    group('公历与农历', 'Gregorian & lunar dates', [
      date, '(cn5.6)', join(date, '(cn5.5)'), join('(cn5.2) + (cn5.4)', '(cn5.6)'), join(date, '(cn1)'),
      '(cn5.5) + " · " + (cn1)', join('(cn5.6)', '(cn1)'), join('(cn5.5)', '(cn1)', '(cn4.3)'), join(date, '(cn2.5)'),
    ]),
    group('节日倒计时', 'Festival countdowns', [
      '(cn2)', festival, join('(cn1)', '(cn2)'), join('(cn1)', festival), join(festival, next),
    ]),
    group('国风混搭', 'Chinese calendar & live data', [
      ...['cn1', 'cn2.5', 'cn2.6'].map(code => join('(' + code + ')', '(w10) + "°"')),
      join('(cn4.3)', heart), join('(cn1)', shortBattery), join('(cn1)', label('步', 'Steps', 'ai12')),
      join('(cn2.5)', range), join('(cn4.3)', '(w10) + "°"', rain),
    ]),
  ]
}
