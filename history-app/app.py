# -*- coding: utf-8 -*-
"""글로벌비전교회 연혁 — 미니앱 백엔드

연혁 기록(138건 시드)과 목사님이 올린 사진을 파일로 보관한다.
사진은 원본을 줄인 화면용(full, 긴 변 1600px)과 목록용(thumb, 360px) 두 장으로 받는다.
요청 본문 상한(192KB) 때문에 사진은 잘라서 여러 번 받아(tmp/) 이어 붙인다.
"""
import os
import re
import json
import time
import fcntl
import base64
import secrets
from flask import Flask, jsonify, request, send_file, abort

BASE = os.path.dirname(os.path.abspath(__file__))


def pick_data_dir():
    """미니앱은 자기가 시작한 폴더를 데이터 자리로 준다. 로컬 시험 때는 DATA_DIR로 지정한다."""
    cands = []
    env = os.environ.get("DATA_DIR")
    if env:
        cands.append(env)
    cwd = os.getcwd()
    if cwd and os.path.abspath(cwd) not in ("/", BASE):
        cands.append(cwd)
    cands.append(os.path.join(BASE, "_data"))
    for c in cands:
        try:
            os.makedirs(c, exist_ok=True)
            probe = os.path.join(c, ".probe")
            with open(probe, "w") as f:
                f.write("x")
            os.remove(probe)
            return c
        except Exception:
            continue
    return os.path.join(BASE, "_data")


DATA = pick_data_dir()
PHOTOS = os.path.join(DATA, "photos")
TMP = os.path.join(DATA, "tmp")
DB = os.path.join(DATA, "history.json")
LOCK = os.path.join(DATA, "lock")
SEED = os.path.join(BASE, "seed.json")
SEED_DATA = json.loads(r'''{"church": "글로벌비전교회", "range": "1997-03-23 ~ 2026-10-25", "items": [{"date": "1997-03-23", "dateLabel": "1997. 3. 23", "category": "교육", "title": "GV청소년선교회 설립 (대표 박재용 전도사)", "note": "청소년 선교·교육 단체로 출발. 훗날 사단법인 GV청소년문화교육원(2017)으로 이어짐", "source": "홈페이지 연혁"}, {"date": "2005-04-11", "dateLabel": "2005. 4. 11", "category": "교역자", "title": "박재용 목사 안수", "note": "", "source": "홈페이지 연혁"}, {"date": "2005-05-01", "dateLabel": "2005. 5. 1", "category": "교회행사", "title": "교회 기도처 설립 (서울시 강동구 고덕동)", "note": "설립 전 기도처 단계의 시작", "source": "홈페이지 연혁"}, {"date": "2008-03", "dateLabel": "2008. 3.", "category": "교회행사", "title": "교회 기도처 이전 (서울시 강동구 상일동)", "note": "(월까지 확인)", "source": "홈페이지 연혁"}, {"date": "2009-11-09", "dateLabel": "2009. 11. 9", "category": "교회행사", "title": "세례식 (이수지·홍다현)", "note": "설립 전 기도처 시절의 세례", "source": "홈페이지 연혁"}, {"date": "2010-05-15", "dateLabel": "2010. 5. 15", "category": "교회행사", "title": "글로벌비전교회 설립 (담임 박재용 목사)", "note": "고덕동 기도처에서 출발해 상일동에서 교회로 설립", "source": "홈페이지 연혁"}, {"date": "2010-05-15", "dateLabel": "2010. 5. 15", "category": "교역자", "title": "이정미 전도사·김재관 전도사 부임", "note": "설립과 같은 날 부임", "source": "홈페이지 연혁"}, {"date": "2010-10", "dateLabel": "2010. 10.", "category": "교회행사", "title": "학습·세례·입교식", "note": "(월까지 확인)", "source": "홈페이지 연혁"}, {"date": "2010-12-24", "dateLabel": "2010. 12. 24", "category": "교회행사", "title": "성탄전야제", "note": "이후 해마다 이어짐", "source": "홈페이지 연혁"}, {"date": "2011-02", "dateLabel": "2011. 2.", "category": "교회행사", "title": "정기 목요찬양집회 시작", "note": "(월까지 확인)", "source": "홈페이지 연혁"}, {"date": "2011-05-15", "dateLabel": "2011. 5. 15", "category": "교회행사", "title": "설립 1주년 감사예배", "note": "", "source": "홈페이지 연혁"}, {"date": "2011-07-17", "dateLabel": "2011. 7. 17~30", "category": "선교", "title": "중국 단기선교 (바우터우)", "note": "박재용 목사·전자옥 사모 등 11명", "source": "홈페이지 연혁"}, {"date": "2011-11-12", "dateLabel": "2011. 11. 12", "category": "교회행사", "title": "중·고·청 주최 새생명축제", "note": "첫 새생명축제", "source": "홈페이지 연혁"}, {"date": "2011-11-16", "dateLabel": "2011. 11. 16", "category": "교회행사", "title": "세례식 (박한민)", "note": "", "source": "홈페이지 연혁"}, {"date": "2011-12-24", "dateLabel": "2011. 12. 24", "category": "교회행사", "title": "성탄전야제", "note": "", "source": "홈페이지 연혁"}, {"date": "2012-04", "dateLabel": "2012. 4.", "category": "교역자", "title": "장윤희 전도사 부임", "note": "(월까지 확인)", "source": "홈페이지 연혁"}, {"date": "2012-05-13", "dateLabel": "2012. 5. 13", "category": "교회행사", "title": "설립 2주년 감사예배", "note": "", "source": "홈페이지 연혁"}, {"date": "2012-07-15", "dateLabel": "2012. 7. 15~28", "category": "선교", "title": "중국 단기선교 (호허하우터·바우터우)", "note": "", "source": "홈페이지 연혁"}, {"date": "2012-09-24", "dateLabel": "2012. 9. 24~29", "category": "선교", "title": "중국 단기선교 「가정교회지도자 세미나」", "note": "현지 지도자 교육을 겸한 선교", "source": "홈페이지 연혁"}, {"date": "2012-10", "dateLabel": "2012. 10.", "category": "교역자", "title": "장윤희 전도사 사임", "note": "(월까지 확인)", "source": "홈페이지 연혁"}, {"date": "2012-12-24", "dateLabel": "2012. 12. 24", "category": "교회행사", "title": "성탄전야제", "note": "", "source": "홈페이지 연혁"}, {"date": "2013-02", "dateLabel": "2013. 2.", "category": "교역자", "title": "김주표 전도사 부임", "note": "(월까지 확인)", "source": "홈페이지 연혁"}, {"date": "2013-05-12", "dateLabel": "2013. 5. 12", "category": "교회행사", "title": "설립 3주년 감사예배", "note": "", "source": "홈페이지 연혁"}, {"date": "2013-07-14", "dateLabel": "2013. 7. 14~27", "category": "선교", "title": "중국 단기선교 (시안·난닝)", "note": "", "source": "홈페이지 연혁"}, {"date": "2013-08", "dateLabel": "2013. 8.", "category": "교역자", "title": "김재관 전도사 사임", "note": "(월까지 확인)", "source": "홈페이지 연혁"}, {"date": "2013-12-24", "dateLabel": "2013. 12. 24", "category": "교회행사", "title": "성탄전야제", "note": "", "source": "홈페이지 연혁"}, {"date": "2014-01", "dateLabel": "2014. 1.", "category": "교역자", "title": "김주표 전도사 사임", "note": "(월까지 확인)", "source": "홈페이지 연혁"}, {"date": "2014-03", "dateLabel": "2014. 3.", "category": "교회행사", "title": "전교인 야외예배 (부산)", "note": "(월까지 확인)", "source": "홈페이지 연혁"}, {"date": "2014-05-11", "dateLabel": "2014. 5. 11", "category": "교회행사", "title": "설립 4주년 감사예배", "note": "", "source": "홈페이지 연혁"}, {"date": "2014-07-20", "dateLabel": "2014. 7. 20~8. 2", "category": "선교", "title": "중국 단기선교 (베이하이)", "note": "", "source": "홈페이지 연혁"}, {"date": "2014-10", "dateLabel": "2014. 10.", "category": "교회행사", "title": "제1회 체육대회 (누리보듬 선교회)", "note": "(월까지 확인)", "source": "홈페이지 연혁"}, {"date": "2014-11-16", "dateLabel": "2014. 11. 16", "category": "교회행사", "title": "세례식 (박한민)", "note": "홈페이지 연혁에는 2011.11.16 세례식과 같은 이름·같은 날짜로 적혀 있어 중복 표기로 보임", "source": "홈페이지 연혁"}, {"date": "2014-11-16", "dateLabel": "2014. 11. 16", "category": "교회행사", "title": "추수감사절 기념 제1회 새생명축제", "note": "", "source": "홈페이지 연혁"}, {"date": "2014-12", "dateLabel": "2014. 12.", "category": "교역자", "title": "이정미 전도사 사임", "note": "(월까지 확인)", "source": "홈페이지 연혁"}, {"date": "2015-02", "dateLabel": "2015. 2.", "category": "교역자", "title": "김문교 교육전도사 부임", "note": "교육 담당 교역자", "source": "홈페이지 연혁"}, {"date": "2015-03", "dateLabel": "2015. 3.", "category": "교육", "title": "웨스트민스터 소요리문답 제1기 교육 개강", "note": "성도 대상 신앙 교육 과정의 시작. 이후 해마다 이어짐", "source": "홈페이지 연혁"}, {"date": "2015-04-05", "dateLabel": "2015. 4. 5", "category": "교회행사", "title": "세례식 및 입교식", "note": "", "source": "홈페이지 연혁"}, {"date": "2015-05-17", "dateLabel": "2015. 5. 17", "category": "교회행사", "title": "설립 5주년 감사예배", "note": "", "source": "홈페이지 연혁"}, {"date": "2015-07-14", "dateLabel": "2015. 7. 14~25", "category": "선교", "title": "일본 단기선교 (가고시마)", "note": "", "source": "홈페이지 연혁"}, {"date": "2015-08-07", "dateLabel": "2015. 8. 7~9", "category": "교회행사", "title": "제1회 전교인 수양회 (봉수대 오토캠핑장)", "note": "이후 해마다 전교인 수양회로 이어짐", "source": "홈페이지 연혁"}, {"date": "2015-11-15", "dateLabel": "2015. 11. 15", "category": "교회행사", "title": "제2회 새생명축제", "note": "", "source": "홈페이지 연혁"}, {"date": "2015-12-24", "dateLabel": "2015. 12. 24", "category": "교회행사", "title": "성탄전야제", "note": "", "source": "홈페이지 연혁"}, {"date": "2016-02-15", "dateLabel": "2016. 2. 15~19", "category": "선교", "title": "필리핀 단기선교 (두마게티)", "note": "박재용 목사·전자옥 사모·박주찬 등 6명", "source": "홈페이지 연혁"}, {"date": "2016-03", "dateLabel": "2016. 3.", "category": "교육", "title": "웨스트민스터 소요리문답 제2기 교육 개강", "note": "(월까지 확인)", "source": "홈페이지 연혁"}, {"date": "2016-05-15", "dateLabel": "2016. 5. 15", "category": "교회행사", "title": "설립 6주년 감사 찬양페스티벌", "note": "홈페이지 연혁은 5.13으로 적었으나 주보(2016-04-03)가 5월 15일 오후 4시로 안내", "source": "주보 2016-04-03"}, {"date": "2016-07-18", "dateLabel": "2016. 7. 18~23", "category": "선교", "title": "중국 단기선교 (대련·단동·연변)", "note": "", "source": "홈페이지 연혁"}, {"date": "2016-08-04", "dateLabel": "2016. 8. 4~6", "category": "교육", "title": "비전컨퍼런스 (청소년 연합)", "note": "여름 사역의 청소년 집회", "source": "주보 2016-06-12"}, {"date": "2016-08-12", "dateLabel": "2016. 8. 12~15", "category": "교회행사", "title": "제2회 전교인 수양회 (봉수대 오토캠핑장)", "note": "", "source": "홈페이지 연혁"}, {"date": "2016-09-11", "dateLabel": "2016. 9.", "category": "교육", "title": "신앙 기초 말씀 훈련 「성경맥잡기」 개설 (매주 토요일)", "note": "주보 2016-09-11에 개설 안내. 교육비 무료·교재비 1만원", "source": "주보 2016-09-11"}, {"date": "2016-11-20", "dateLabel": "2016. 11. 20", "category": "교회행사", "title": "제3회 새생명축제", "note": "", "source": "홈페이지 연혁"}, {"date": "2016-12-18", "dateLabel": "2016. 12. 18", "category": "교역자", "title": "최경애 목사 부임 (유초등부·전도 담당)", "note": "새로 오신 교역자로 주보에 안내", "source": "주보 2016-12-18"}, {"date": "2016-12-24", "dateLabel": "2016. 12. 24", "category": "교회행사", "title": "성탄전야제", "note": "", "source": "홈페이지 연혁"}, {"date": "2016-12-25", "dateLabel": "2016. 12. 25", "category": "교육", "title": "교육부 교사훈련 교육 실시", "note": "교사 의무참여, 예비 교사 신청", "source": "주보 2016-12-25"}, {"date": "2017-03", "dateLabel": "2017. 3.", "category": "교육", "title": "웨스트민스터 소요리문답 제3기 교육 개강", "note": "(월까지 확인)", "source": "홈페이지 연혁"}, {"date": "2017-03-23", "dateLabel": "2017. 3. 23", "category": "교육", "title": "사단법인 GV청소년문화교육원 설립", "note": "청소년 문화·교육 사역의 법인화. 3.25 동서울아트홀 발족식", "source": "홈페이지 연혁"}, {"date": "2017-05-14", "dateLabel": "2017. 5. 14", "category": "교회행사", "title": "설립 7주년 워십 페스티벌", "note": "홈페이지 연혁은 5.13, 주보(2017-04-30·05-14)는 5월 14일 설립7주년 감사예배", "source": "주보 2017-05-14"}, {"date": "2017-07-07", "dateLabel": "2017. 7. 7~15", "category": "선교", "title": "일본 단기선교 (고베)", "note": "", "source": "홈페이지 연혁"}, {"date": "2017-07-31", "dateLabel": "2017. 7. 31~8. 2", "category": "교육", "title": "비전컨퍼런스 (가평 승동기도원)", "note": "청소년 연합 여름집회", "source": "주보 2017-07-16"}, {"date": "2017-08-11", "dateLabel": "2017. 8. 11~13", "category": "교회행사", "title": "제3회 전교인 수양회 (봉수대 오토캠핑장)", "note": "", "source": "홈페이지 연혁"}, {"date": "2017-11-19", "dateLabel": "2017. 11. 19", "category": "교회행사", "title": "세례식 및 입교식 (세례 박재현, 입교 이승우)", "note": "", "source": "홈페이지 연혁"}, {"date": "2017-11-19", "dateLabel": "2017. 11. 19", "category": "교회행사", "title": "제4회 새생명축제", "note": "", "source": "홈페이지 연혁"}, {"date": "2017-12-24", "dateLabel": "2017. 12. 24", "category": "교회행사", "title": "성탄전야제", "note": "", "source": "홈페이지 연혁"}, {"date": "2018-03", "dateLabel": "2018. 3.", "category": "교육", "title": "웨스트민스터 소요리문답 제4기 교육 개강", "note": "(월까지 확인)", "source": "홈페이지 연혁"}, {"date": "2018-03-22", "dateLabel": "2018. 3. 22", "category": "교육", "title": "이슬람 세미나 (유해석 선교사)", "note": "저녁 7~9시, 교회에서 출발", "source": "주보 2018-03-04"}, {"date": "2018-05-14", "dateLabel": "2018. 5. 14", "category": "교회행사", "title": "설립 8주년 미니 콘서트", "note": "", "source": "홈페이지 연혁"}, {"date": "2018-07-16", "dateLabel": "2018. 7. 16~27", "category": "선교", "title": "중국 단기선교 (대련·단동·백두산)", "note": "주보 사전 안내(2018-06-17)는 7.19~28 중국 단동·연길·장백으로 안내", "source": "홈페이지 연혁"}, {"date": "2018-08-18", "dateLabel": "2018. 8. 18~20", "category": "교회행사", "title": "제4회 전교인 수양회 (봉수대 오토캠핑장)", "note": "", "source": "홈페이지 연혁"}, {"date": "2018-11-11", "dateLabel": "2018. 11. 11", "category": "교회행사", "title": "제5회 새생명축제", "note": "", "source": "홈페이지 연혁"}, {"date": "2018-12-24", "dateLabel": "2018. 12. 24", "category": "교회행사", "title": "성탄전야제", "note": "", "source": "홈페이지 연혁"}, {"date": "2019-01-14", "dateLabel": "2019. 1. 14", "category": "교육", "title": "바이블컨퍼런스 (청소년)", "note": "주보 2019-01-13 「내일부터 시작」. 종료일은 주보에 없음", "source": "주보 2019-01-13"}, {"date": "2019-02-18", "dateLabel": "2019. 2. 18~23", "category": "선교", "title": "중국 단기선교 (단동) 「가정교회 목사교육」", "note": "박재용 목사·이태용 목사·김문교 전도사·박재현 형제. 현지 목회자 교육을 겸함", "source": "홈페이지 연혁"}, {"date": "2019-03", "dateLabel": "2019. 3.", "category": "교육", "title": "웨스트민스터 소요리문답 제5기 교육 개강", "note": "(월까지 확인)", "source": "홈페이지 연혁"}, {"date": "2019-05-18", "dateLabel": "2019. 5. 18", "category": "교회행사", "title": "설립 9주년 「담임목사 위임, 장로·권사 임직식」", "note": "위임 박재용 목사 · 장로 백형대 · 권사 진영옥·이해영", "source": "홈페이지 연혁"}, {"date": "2019-06-02", "dateLabel": "2019. 6. 2", "category": "교회행사", "title": "전교인 야외예배 (어린이대공원)", "note": "", "source": "홈페이지 연혁"}, {"date": "2019-08-06", "dateLabel": "2019. 8. 6~13", "category": "선교", "title": "중국 단기선교 (단동) 의약품 지원", "note": "박재용 목사·전자옥 사모·진영옥 권사", "source": "홈페이지 연혁"}, {"date": "2019-08-15", "dateLabel": "2019. 8. 15~18", "category": "교회행사", "title": "제5회 전교인 수양회 (봉수대 오토캠핑장)", "note": "", "source": "홈페이지 연혁"}, {"date": "2019-11-10", "dateLabel": "2019. 11. 10", "category": "교회행사", "title": "제6회 새생명축제", "note": "", "source": "홈페이지 연혁"}, {"date": "2019-12-24", "dateLabel": "2019. 12. 24", "category": "교회행사", "title": "제1회 글비성탄어워즈 (성탄전야)", "note": "", "source": "홈페이지 연혁"}, {"date": "2020-01-31", "dateLabel": "2020. 1. 31", "category": "교역자", "title": "김문교 교육전도사 사임", "note": "2015년 2월 부임 이후 5년", "source": "홈페이지 연혁"}, {"date": "2020-03", "dateLabel": "2020. 3.", "category": "교육", "title": "웨스트민스터 소요리문답 제6기 교육 개강", "note": "(월까지 확인)", "source": "홈페이지 연혁"}, {"date": "2020-03-22", "dateLabel": "2020. 3. 22", "category": "교회행사", "title": "코로나19로 주일 오후 「꿈이 있는 예배」 중단", "note": "총회·지역사회 의견을 수렴한 결정", "source": "주보 2020-03-22"}, {"date": "2020-05-17", "dateLabel": "2020. 5. 17", "category": "교회행사", "title": "설립 10주년 기념 감사예배", "note": "", "source": "홈페이지 연혁"}, {"date": "2020-08-14", "dateLabel": "2020. 8. 14~16", "category": "교회행사", "title": "제6회 전교인 수양회 (봉수대 오토캠핑장)", "note": "", "source": "홈페이지 연혁"}, {"date": "2020-09", "dateLabel": "2020. 9.", "category": "교회행사", "title": "정기 월요찬양집회 시작", "note": "(월까지 확인)", "source": "홈페이지 연혁"}, {"date": "2020-11-15", "dateLabel": "2020. 11. 15", "category": "교회행사", "title": "제7회 새생명축제", "note": "주보(2020-10-25)는 코로나19로 새생명축제 대신 성도 초청 「홈커밍데이」로 진행한다고 안내", "source": "홈페이지 연혁"}, {"date": "2021-03", "dateLabel": "2021. 3.", "category": "교육", "title": "웨스트민스터 소요리문답 제7기 교육 개강", "note": "(월까지 확인)", "source": "홈페이지 연혁"}, {"date": "2021-03", "dateLabel": "2021. 3.", "category": "교회행사", "title": "매월 첫 주 전교인 ZOOM 작정새벽예배 시작", "note": "(월까지 확인)", "source": "홈페이지 연혁"}, {"date": "2021-05-23", "dateLabel": "2021. 5. 23", "category": "교회행사", "title": "설립 11주년 홈커밍데이", "note": "", "source": "홈페이지 연혁"}, {"date": "2021-08-26", "dateLabel": "2021. 8. 26~29", "category": "교회행사", "title": "제7회 전교인 수양회 (봉수대 오토캠핑장)", "note": "", "source": "홈페이지 연혁"}, {"date": "2021-11-01", "dateLabel": "2021. 11. 1", "category": "교역자", "title": "전소희 교육전도사 부임", "note": "", "source": "홈페이지 연혁"}, {"date": "2021-11-21", "dateLabel": "2021. 11. 21", "category": "교회행사", "title": "제8회 새생명축제", "note": "", "source": "홈페이지 연혁"}, {"date": "2021-12-24", "dateLabel": "2021. 12. 24", "category": "교회행사", "title": "제2회 글비성탄어워즈 (성탄전야)", "note": "", "source": "홈페이지 연혁"}, {"date": "2022-01-13", "dateLabel": "2022. 1. 13~15", "category": "교육", "title": "청소년 연합수련회 「바이블컨퍼런스」", "note": "주보(2022-01-08)에 「2021년 1월 13일」로 적혀 있으나 2022년 1월로 봄", "source": "주보 2022-01-08"}, {"date": "2022-01-30", "dateLabel": "2022. 1. 30", "category": "교육", "title": "교육부 워크샵", "note": "가정주일에 진행한다고 주보(2022-01-08)에 안내", "source": "주보 2022-01-08"}, {"date": "2022-03", "dateLabel": "2022. 3.", "category": "교육", "title": "웨스트민스터 소요리문답 제8기 교육 개강", "note": "(월까지 확인)", "source": "홈페이지 연혁"}, {"date": "2022-04-11", "dateLabel": "2022. 4. 11", "category": "선교", "title": "제103회 서울강동노회에서 담임목사 총회선교 파송이사로 선출", "note": "", "source": "홈페이지 연혁"}, {"date": "2022-04-17", "dateLabel": "2022. 4. 17", "category": "교회행사", "title": "세례식 (아셈굴·박채원·이다은)", "note": "", "source": "홈페이지 연혁"}, {"date": "2022-05-14", "dateLabel": "2022. 5. 14", "category": "교회행사", "title": "설립 12주년 기념 제1회 해피 패스티벌", "note": "", "source": "홈페이지 연혁"}, {"date": "2022-07", "dateLabel": "2022. 7.", "category": "교육", "title": "여름 비전컨퍼런스", "note": "주보(2022-07-31·08-07)에 「은혜가운데 마쳤다」만 확인되고 정확한 일자는 없음", "source": "주보 2022-07-31"}, {"date": "2022-08-25", "dateLabel": "2022. 8. 25~28", "category": "교회행사", "title": "제8회 전교인 수양회 (송지호 오토캠핑장)", "note": "", "source": "홈페이지 연혁"}, {"date": "2022-10-22", "dateLabel": "2022. 10. 22", "category": "교회행사", "title": "청년부 주최 「구도자의 예배」", "note": "주제 「내 마음의 참된 쉼」, 오후 6시 예배당", "source": "홈페이지 연혁"}, {"date": "2022-11-20", "dateLabel": "2022. 11. 20", "category": "교회행사", "title": "추수감사절 기념 제9회 새생명축제", "note": "", "source": "홈페이지 연혁"}, {"date": "2022-12-24", "dateLabel": "2022. 12. 24", "category": "교회행사", "title": "제3회 글비성탄어워즈 (성탄전야)", "note": "", "source": "홈페이지 연혁"}, {"date": "2022-12-25", "dateLabel": "2022. 12. 25", "category": "교역자", "title": "황철환 부목사 부임", "note": "청년부 담당", "source": "홈페이지 연혁"}, {"date": "2023-01-12", "dateLabel": "2023. 1. 12~14", "category": "교육", "title": "2023 바이블 컨퍼런스 (가평 승동기도원)", "note": "청소년 연합 겨울집회", "source": "주보 2023-01-08"}, {"date": "2023-01-29", "dateLabel": "2023. 1. 29", "category": "교역자", "title": "전소희 교육전도사 사임", "note": "", "source": "홈페이지 연혁"}, {"date": "2023-05-06", "dateLabel": "2023. 5. 6", "category": "선교", "title": "한상효 강도사 목사 임직 및 선교사 파송 (미국 L.A.)", "note": "임직과 해외 파송을 함께한 예배", "source": "홈페이지 연혁"}, {"date": "2023-05-14", "dateLabel": "2023. 5. 14", "category": "교회행사", "title": "설립 13주년 기념 총동원주일", "note": "", "source": "홈페이지 연혁"}, {"date": "2023-07-27", "dateLabel": "2023. 7. 27~29", "category": "교육", "title": "제39차 전국청소년연합수련회 「비전컨퍼런스」", "note": "주제 「코람데오」, 가평 승동기도원", "source": "주보 2023-06-11"}, {"date": "2023-08-25", "dateLabel": "2023. 8. 25~27", "category": "교회행사", "title": "제9회 전교인 수양회 (송지호 오토캠핑장)", "note": "", "source": "홈페이지 연혁"}, {"date": "2023-12-24", "dateLabel": "2023. 12. 24", "category": "교회행사", "title": "성탄전야제 「성탄전야제 퀴즈쇼」", "note": "", "source": "홈페이지 연혁"}, {"date": "2024-01-25", "dateLabel": "2024. 1. 25~27", "category": "교육", "title": "2024 바이블 컨퍼런스 (가평 승동기도원)", "note": "다음 세대를 위한 2박3일 겨울집회", "source": "주보 2024-01-07"}, {"date": "2024-03-31", "dateLabel": "2024. 3. 31~4. 6", "category": "교육", "title": "필리핀 딸락 Whitestone 신학교 조직신학 강의", "note": "한 주간 조직신학을 강의한 교육 선교", "source": "주보 2024-03-31"}, {"date": "2024-03-31", "dateLabel": "2024. 3. 31", "category": "교회행사", "title": "세례식 (문영순·손주하) 및 유아세례 (채예나)", "note": "", "source": "홈페이지 연혁"}, {"date": "2024-05-05", "dateLabel": "2024. 5. 5", "category": "교역자", "title": "김성미 강도사 부임", "note": "", "source": "홈페이지 연혁"}, {"date": "2024-05-12", "dateLabel": "2024. 5. 12", "category": "교회행사", "title": "설립 14주년 기념 「홈커밍데이」", "note": "", "source": "홈페이지 연혁"}, {"date": "2024-06-04", "dateLabel": "2024. 6. 4", "category": "교회행사", "title": "김성미 강도사 목사 임직", "note": "", "source": "홈페이지 연혁"}, {"date": "2024-07-22", "dateLabel": "2024. 7. 22~24", "category": "교육", "title": "2024 비전컨퍼런스 (가평 승동기도원)", "note": "주제 「거듭남」", "source": "주보 2024-06-09"}, {"date": "2024-08-29", "dateLabel": "2024. 8. 29~9. 1", "category": "교회행사", "title": "제10회 전교인 수양회 (송지호 오토캠핑장)", "note": "", "source": "홈페이지 연혁"}, {"date": "2024-10-24", "dateLabel": "2024. 10. 24", "category": "교육", "title": "2024 영혼사랑전도대회", "note": "백석신학대학원 학우 27명이 예배·전도로 참여", "source": "주보 2024-10-13"}, {"date": "2024-12-26", "dateLabel": "2024. 12. 26", "category": "교육", "title": "「하나님의 창: The Window of God」 조직신학 교육 시작 (매주 목요일)", "note": "신대원생·목회자와 함께 오전 11시~오후 3시, 2025년 3월까지 이어짐", "source": "주보 2024-12-15"}, {"date": "2025-01-05", "dateLabel": "2025. 1. 5", "category": "교역자", "title": "황철환 부목사 사임", "note": "", "source": "홈페이지 연혁"}, {"date": "2025-01-23", "dateLabel": "2025. 1. 23~25", "category": "교육", "title": "2025 바이블컨퍼런스", "note": "청소년 겨울집회", "source": "주보 2025-01-19"}, {"date": "2025-03-23", "dateLabel": "2025. 3. 23~26", "category": "교육", "title": "백석총회 교육부 실행위원으로 「강도사연수」 참여", "note": "3박4일 일정", "source": "주보 2025-03-23"}, {"date": "2025-04-13", "dateLabel": "2025. 4. 13", "category": "교역자", "title": "정해영 부목사 부임", "note": "", "source": "홈페이지 연혁"}, {"date": "2025-05-18", "dateLabel": "2025. 5. 18", "category": "교회행사", "title": "설립 15주년 감사주일", "note": "주보(2025-05-11)에 다음 주 설립15주년 감사주일로 안내", "source": "주보 2025-05-11"}, {"date": "2025-06-15", "dateLabel": "2025. 6. 15", "category": "교육", "title": "웨스트민스터 소요리문답 교육 새로 시작 (주보 표기 제8기)", "note": "주일 오후 3시 30분, 교재비 1만원·수료증 수여", "source": "주보 2025-06-15"}, {"date": "2025-07-27", "dateLabel": "2025. 7. 27", "category": "교육", "title": "전국청소년 비전컨퍼런스 (GV 개최)", "note": "주보(2025-07-27)에 「이번 주 개최」로만 적혀 정확한 일자는 확인되지 않음", "source": "주보 2025-07-27"}, {"date": "2025-09-21", "dateLabel": "2025. 9. 21", "category": "교육", "title": "교육원 착공예배 (포천)", "note": "예배 후 포천에서 착공예배", "source": "주보 2025-09-21"}, {"date": "2025-11-09", "dateLabel": "2025. 11. 9", "category": "교회행사", "title": "새생명축제", "note": "주보(2025-09-14~11-09)에 11월 9일로 안내. 진행 결과는 주보에 없음", "source": "주보 2025-09-14"}, {"date": "2025-12-24", "dateLabel": "2025. 12. 24", "category": "교회행사", "title": "성탄절 전야제 예배 (선물교환)", "note": "저녁 7시. 25일 성탄절 예배는 오전 11시", "source": "주보 2025-12-21"}, {"date": "2026-01-04", "dateLabel": "2026. 1. 4", "category": "교육", "title": "웨스트민스터 소요리문답 제9기 교육 시작", "note": "주일 오후 3시 30분, 교재비 1만원·수료증 수여. 신앙 기초 말씀 훈련 「성경맥잡기」(토요일 오후 4시)도 함께 안내", "source": "주보 2026-01-04"}, {"date": "2026-03-22", "dateLabel": "2026. 3. 22~25", "category": "교육", "title": "총회 강도사 연수 참여 (3박4일)", "note": "", "source": "주보 2026-03-22"}, {"date": "2026-06-14", "dateLabel": "2026. 6. 14", "category": "교역자", "title": "전미영 강도사·신창목 전도사 부임", "note": "주보(2026-06-21)에 「지난주 부임」으로 안내", "source": "주보 2026-06-21"}, {"date": "2026-07-27", "dateLabel": "2026. 7. 27~29", "category": "교육", "title": "전국 청소년 연합수련회 「2026 비전 컨퍼런스」 (승동기도원)", "note": "2박3일", "source": "주보 2026-07-19"}, {"date": "2026-08-30", "dateLabel": "2026. 8. 30", "category": "교육", "title": "교육원 건축을 위한 예배 (현천식품)", "note": "예배 후 현천식품에서 드림", "source": "주보 2026-08-30"}, {"date": "2026-09-27", "dateLabel": "2026. 9. 27", "category": "교육", "title": "교육원 설립을 위한 예배 (현천식품)", "note": "", "source": "주보 2026-09-27"}, {"date": "2026-10-25", "dateLabel": "2026. 10. 25", "category": "교육", "title": "교육원 건립을 위한 예배 (현천)", "note": "4주 작정 토요전도대회도 같은 주에 시작", "source": "주보 2026-10-25"}]}''')

CATEGORIES = ["선교", "교육", "교회행사", "교역자"]
MAX_PART_CHARS = 64000          # base64 한 조각(약 48KB)
MAX_PHOTO_BYTES = 6 * 1024 * 1024

app = Flask(__name__)
app.config["MAX_CONTENT_LENGTH"] = 192 * 1024


# ---------------------------------------------------------------- 저장소
def ensure_dirs():
    for d in (DATA, PHOTOS, TMP):
        os.makedirs(d, exist_ok=True)


class Lock:
    def __enter__(self):
        ensure_dirs()
        self.f = open(LOCK, "w")
        fcntl.flock(self.f, fcntl.LOCK_EX)
        return self

    def __exit__(self, *a):
        fcntl.flock(self.f, fcntl.LOCK_UN)
        self.f.close()


def read_db():
    ensure_dirs()
    if os.path.exists(DB):
        with open(DB, "r", encoding="utf-8") as f:
            db = json.load(f)
        if not db.get("items"):
            return seed_db()
        return db
    return seed_db()


def write_db(db):
    ensure_dirs()
    tmp = DB + ".tmp"
    with open(tmp, "w", encoding="utf-8") as f:
        json.dump(db, f, ensure_ascii=False, separators=(",", ":"))
    os.replace(tmp, DB)


def seed_db():
    """처음 열 때 연혁 138건을 넣는다. 이후에는 손대지 않는다."""
    try:
        with open(SEED, "r", encoding="utf-8") as f:
            src = json.load(f)
    except FileNotFoundError:
        src = SEED_DATA
    items = []
    for n, it in enumerate(src.get("items", []), start=1):
        items.append({
            "id": "s%04d" % n,
            "date": it["date"],
            "dateLabel": it.get("dateLabel") or it["date"],
            "category": it["category"],
            "title": it["title"],
            "note": it.get("note") or "",
            "source": it.get("source") or "",
        })
    db = {
        "church": src.get("church", "글로벌비전교회"),
        "range": src.get("range", ""),
        "seeded": len(items),
        "items": items,
        "photos": [],
    }
    write_db(db)
    return db


def pad(n, w=4):
    return str(n).zfill(w)


def new_item_id(db):
    used = {i["id"] for i in db["items"]}
    n = 1
    while "u%04d" % n in used:
        n += 1
    return "u%04d" % n


# ---------------------------------------------------------------- 응답
def ok(**kw):
    kw["ok"] = True
    return jsonify(kw)


def bad(msg, code=400):
    return jsonify(ok=False, error=msg), code


def photo_id_ok(pid):
    return bool(re.fullmatch(r"[a-f0-9]{8}", pid or ""))


def public_items(db):
    by_item = {}
    for p in db.get("photos", []):
        by_item.setdefault(p["item"], []).append(p)
    out = []
    for it in sorted(db["items"], key=lambda x: (x["date"], x["id"])):
        ps = sorted(by_item.get(it["id"], []), key=lambda p: (p.get("pos", 0), p["id"]))
        row = dict(it)
        row["year"] = int(it["date"][:4])
        row["photos"] = [{"id": p["id"], "w": p.get("w"), "h": p.get("h")} for p in ps]
        out.append(row)
    cats = {c: 0 for c in CATEGORIES}
    for it in db["items"]:
        cats[it["category"]] = cats.get(it["category"], 0) + 1
    years = sorted({int(i["date"][:4]) for i in db["items"]})
    with_photo = len({p["item"] for p in db.get("photos", [])})
    stats = {
        "total": len(db["items"]),
        "categories": cats,
        "photos": len(db.get("photos", [])),
        "withPhoto": with_photo,
        "firstYear": years[0] if years else None,
        "lastYear": years[-1] if years else None,
    }
    return out, stats


# ---------------------------------------------------------------- 화면에 처음 주는 값
@app.get("/api/load")
def load():
    db = read_db()
    items, stats = public_items(db)
    return jsonify(items=items, stats=stats)


@app.get("/api/state")
def state():
    db = read_db()
    items, stats = public_items(db)
    return jsonify(ok=True, items=items, stats=stats)


# ---------------------------------------------------------------- 기록
@app.post("/api/item/create")
def item_create():
    b = request.get_json(silent=True) or {}
    date = (b.get("date") or "").strip()
    if not re.fullmatch(r"\d{4}-\d{2}(-\d{2})?", date):
        return bad("날짜를 골라 주세요.")
    if len(date) == 7:
        date = date + "-01"
        label = "%s. %d." % (date[:4], int(date[5:7]))
    else:
        label = "%s. %d. %d." % (date[:4], int(date[5:7]), int(date[8:10]))
    cat = (b.get("category") or "").strip()
    if cat not in CATEGORIES:
        return bad("분류를 골라 주세요.")
    title = (b.get("title") or "").strip()[:120]
    if not title:
        return bad("제목을 적어 주세요.")
    note = (b.get("note") or "").strip()[:400]
    with Lock():
        db = read_db()
        item = {
            "id": new_item_id(db),
            "date": date,
            "dateLabel": label,
            "category": cat,
            "title": title,
            "note": note,
            "source": "직접 적음",
        }
        db["items"].append(item)
        write_db(db)
    return ok(item=item)


@app.post("/api/item/update")
def item_update():
    b = request.get_json(silent=True) or {}
    iid = (b.get("id") or "").strip()
    with Lock():
        db = read_db()
        item = next((i for i in db["items"] if i["id"] == iid), None)
        if not item:
            return bad("그 기록을 찾지 못했습니다.", 404)
        if "title" in b:
            t = (b.get("title") or "").strip()[:120]
            if not t:
                return bad("제목을 적어 주세요.")
            item["title"] = t
        if "note" in b:
            item["note"] = (b.get("note") or "").strip()[:400]
        if "category" in b and b["category"] in CATEGORIES:
            item["category"] = b["category"]
        write_db(db)
    return ok(item=item)


# ---------------------------------------------------------------- 사진
@app.post("/api/photo/begin")
def photo_begin():
    b = request.get_json(silent=True) or {}
    iid = (b.get("id") or b.get("itemId") or "").strip()
    db = read_db()
    if not any(i["id"] == iid for i in db["items"]):
        return bad("그 기록을 찾지 못했습니다.", 404)
    pid = secrets.token_hex(4)
    return ok(photoId=pid, itemId=iid,
              w=int(b.get("w") or 0), h=int(b.get("h") or 0))


@app.post("/api/photo/part")
def photo_part():
    b = request.get_json(silent=True) or {}
    pid = b.get("photoId") or ""
    kind = b.get("kind") or ""
    if not photo_id_ok(pid) or kind not in ("full", "thumb"):
        return bad("사진을 받을 수 없습니다.")
    data = b.get("data") or ""
    if not isinstance(data, str) or len(data) > MAX_PART_CHARS:
        return bad("사진 조각이 너무 큽니다.")
    try:
        raw = base64.b64decode(data, validate=True)
    except Exception:
        return bad("사진 조각이 손상되었습니다.")
    ensure_dirs()
    path = os.path.join(TMP, "%s_%s.part" % (pid, kind))
    size = os.path.getsize(path) if os.path.exists(path) else 0
    if size + len(raw) > MAX_PHOTO_BYTES:
        return bad("사진이 너무 큽니다.")
    with open(path, "ab") as f:
        f.write(raw)
    return ok(bytes=size + len(raw))


@app.post("/api/photo/done")
def photo_done():
    b = request.get_json(silent=True) or {}
    pid = b.get("photoId") or ""
    kind = b.get("kind") or ""
    if not photo_id_ok(pid) or kind not in ("full", "thumb"):
        return bad("사진을 마무리할 수 없습니다.")
    src = os.path.join(TMP, "%s_%s.part" % (pid, kind))
    if not os.path.exists(src) or os.path.getsize(src) == 0:
        return bad("사진 조각이 모자랍니다.")
    dst = os.path.join(PHOTOS, "%s_%s.jpg" % (pid, "f" if kind == "full" else "t"))
    os.replace(src, dst)
    return ok(size=os.path.getsize(dst))


@app.post("/api/photo/commit")
def photo_commit():
    b = request.get_json(silent=True) or {}
    pid = b.get("photoId") or ""
    iid = (b.get("itemId") or b.get("id") or "").strip()
    if not photo_id_ok(pid):
        return bad("사진 번호가 잘못되었습니다.")
    f = os.path.join(PHOTOS, "%s_f.jpg" % pid)
    t = os.path.join(PHOTOS, "%s_t.jpg" % pid)
    if not (os.path.exists(f) and os.path.exists(t)):
        return bad("사진이 아직 다 올라오지 않았습니다.")
    with Lock():
        db = read_db()
        if not any(i["id"] == iid for i in db["items"]):
            return bad("그 기록을 찾지 못했습니다.", 404)
        pos = 1 + max([p.get("pos", 0) for p in db["photos"] if p["item"] == iid], default=-1)
        db.setdefault("photos", []).append({
            "id": pid, "item": iid, "pos": pos,
            "w": int(b.get("w") or 0), "h": int(b.get("h") or 0),
            "added": time.strftime("%Y-%m-%d %H:%M"),
        })
        write_db(db)
    return ok(photoId=pid)


@app.post("/api/photo/order")
def photo_order():
    b = request.get_json(silent=True) or {}
    iid = (b.get("itemId") or "").strip()
    order = b.get("order") or []
    if not isinstance(order, list):
        return bad("순서를 읽지 못했습니다.")
    with Lock():
        db = read_db()
        mine = [p for p in db.get("photos", []) if p["item"] == iid]
        ids = {p["id"] for p in mine}
        clean = [x for x in order if x in ids]
        if len(clean) != len(ids):
            return bad("사진 목록이 맞지 않습니다.")
        for n, pid in enumerate(clean):
            for p in mine:
                if p["id"] == pid:
                    p["pos"] = n
        write_db(db)
    return ok(order=clean)


@app.post("/api/photo/remove")
def photo_remove():
    b = request.get_json(silent=True) or {}
    pid = b.get("photoId") or ""
    if not photo_id_ok(pid):
        return bad("사진 번호가 잘못되었습니다.")
    with Lock():
        db = read_db()
        keep = [p for p in db.get("photos", []) if p["id"] != pid]
        if len(keep) == len(db.get("photos", [])):
            return bad("그 사진을 찾지 못했습니다.", 404)
        db["photos"] = keep
        write_db(db)
    for suf in ("f", "t"):
        p = os.path.join(PHOTOS, "%s_%s.jpg" % (pid, suf))
        if os.path.exists(p):
            try:
                os.remove(p)
            except OSError:
                pass
    return ok(photoId=pid)


@app.get("/api/photo/<pid>")
def photo_file(pid):
    if not photo_id_ok(pid):
        abort(404)
    kind = "t" if (request.args.get("k") or "t") == "t" else "f"
    path = os.path.join(PHOTOS, "%s_%s.jpg" % (pid, kind))
    if not os.path.exists(path):
        abort(404)
    resp = send_file(path, mimetype="image/jpeg", conditional=True, max_age=31536000)
    resp.headers["Cache-Control"] = "public, max-age=31536000, immutable"
    return resp


# ---------------------------------------------------------------- 로컬 확인용
@app.get("/")
def page():
    return send_file(os.path.join(BASE, "index.html"))


if __name__ == "__main__":
    app.run(host="127.0.0.1", port=int(os.environ.get("PORT", "8771")), debug=False)
